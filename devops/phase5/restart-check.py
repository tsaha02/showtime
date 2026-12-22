#!/usr/bin/env python3
"""Before/after cold-boot evidence. No data reset, migrations or service repair."""
import datetime
import fcntl
import hashlib
import json
import os
import pathlib
import re
import secrets
import subprocess
import sys
import tempfile
import time
import urllib.request

ROOT = pathlib.Path('/opt/showtime-phase5')
TABLES = ['User', 'PushSubscription', 'RefreshToken', 'WalletTransaction', 'Movie', 'Event',
          'Theatre', 'Screen', 'SeatLayout', 'Seat', 'Show', 'ShowSeatPrice', 'Booking',
          'BookingSeat', 'Rating', 'RatingVote', 'Coupon', 'Waitlist', 'FoodItem', 'BookingFoodItem', 'GiftCard']
PROBE_KEY = 'showtime:phase5:restart-proof'
NEW_PROBE_TTL = 86400


def snapshot_sql():
    # Functional checksums stay inside Postgres; no account/token rows are returned.
    queries = []
    for table in TABLES:
        queries.append(f"SELECT '{table}', count(*)::text, md5(COALESCE(string_agg(to_jsonb(t)::text, '' ORDER BY t.id), '')) FROM public.\"{table}\" t")
    return ("SELECT 'target', (current_database() = 'showtime_phase5' AND current_user = 'showtime_phase5_app')::text, 'ok'; "
            + ' UNION ALL '.join(queries))


def validate_after(before, after):
    if before['bootId'] == after['bootId']:
        raise RuntimeError('VM has not rebooted since baseline; perform the planned Stop then Start first.')
    if before['tables'] != after['tables']:
        raise RuntimeError('Database snapshot differs. Investigate changes; do not reset data.')
    if before['images'] != after['images']:
        raise RuntimeError('Service image identity changed across restart; review before accepting recovery.')


def probe_diagnosis(saved_at, now, ttl, value, expected, window=3600):
    age = max(0, int((now - datetime.datetime.fromisoformat(saved_at)).total_seconds()))
    if value == expected and value:
        result = 'marker matches'
    elif value:
        result = 'different marker; investigate before changing anything'
    elif ttl == -2 and age >= window:
        result = 'test window elapsed; expiry is expected, persistence test must be repeated'
    else:
        result = 'marker missing before confirmed deadline or unexpected TTL; investigate persistence'
    return {'baselineAgeSeconds': age, 'testWindowSeconds': window, 'testWindowElapsed': age >= window,
            'redisTtlSeconds': ttl, 'markerPresent': bool(value),
            'markerMatches': bool(value) and value == expected, 'assessment': result}


def validate_expired_rearm(before, current, now, ttl, value):
    validate_after(before, current)
    diagnosis = probe_diagnosis(before['savedAt'], now, ttl, value, before['redisProbe'], before.get('probeTtlSeconds', 3600))
    if not diagnosis['testWindowElapsed'] or ttl != -2 or value:
        raise RuntimeError('Rearm allowed only for a confirmed expired/missing test probe; preserve current evidence.')


def save_baseline(file, state, replace_expired=False):
    if file.exists():
        if not replace_expired:
            raise RuntimeError('Existing baseline preserved; explicit expired-test rearm required.')
        history = file.parent / 'restart-history'
        history.mkdir(mode=0o700, exist_ok=True)
        archive = history / (datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ') + '-' + secrets.token_hex(4) + '.json')
        archive.write_bytes(file.read_bytes()); archive.chmod(0o600)
    with tempfile.NamedTemporaryFile(mode='w', dir=file.parent, delete=False) as handle:
        temporary = pathlib.Path(handle.name)
        handle.write(json.dumps(state, indent=2) + '\n')
    temporary.chmod(0o600)
    os.replace(temporary, file)


def main():
    os.umask(0o077)
    if sys.argv[1:] not in [['baseline'], ['verify'], ['diagnose'], ['rearm-expired']]:
        raise RuntimeError('Expected baseline, verify, diagnose or rearm-expired mode.')
    if os.geteuid() != 0 or not (ROOT / 'private/compose.env').is_file():
        raise RuntimeError('Run with sudo on the prepared Phase 5 VM.')
    mode = sys.argv[1]
    lock = (ROOT / 'private/restart-check.lock').open('a')
    fcntl.flock(lock, fcntl.LOCK_EX)
    baseline_file = ROOT / 'private/restart-before.json'
    if mode == 'baseline' and baseline_file.exists():
        raise RuntimeError('A restart baseline is already saved. Preserve it and complete/review the existing test.')
    if mode in ['verify', 'diagnose', 'rearm-expired'] and not baseline_file.is_file():
        raise RuntimeError('Save the before-restart baseline first.')
    if pathlib.Path(__file__).resolve() != ROOT / 'restart-check.py':
        import shutil
        shutil.copyfile(__file__, ROOT / 'restart-check.py')
        (ROOT / 'restart-check.py').chmod(0o700)
    compose = ['docker', 'compose', '--env-file', str(ROOT / 'private/compose.env'), '-f', str(ROOT / 'compose.yaml'), '--profile', 'application']
    def run(args, step):
        try:
            result = subprocess.run(args, capture_output=True, text=True, timeout=60)
        except (OSError, subprocess.TimeoutExpired):
            raise RuntimeError(step + ' could not complete; preserve settings.') from None
        if result.returncode:
            raise RuntimeError(step + ' failed; preserve data and inspect service status privately.')
        return result.stdout.strip()
    if mode == 'diagnose':
        before = json.loads(baseline_file.read_text())
        value = run(compose + ['exec', '-T', 'redis', 'sh', '-c',
            'REDISCLI_AUTH="$REDIS_PASSWORD" redis-cli GET showtime:phase5:restart-proof'], 'Redis probe diagnostic read')
        ttl = int(run(compose + ['exec', '-T', 'redis', 'sh', '-c',
            'REDISCLI_AUTH="$REDIS_PASSWORD" redis-cli TTL showtime:phase5:restart-proof'], 'Redis probe TTL read'))
        result = probe_diagnosis(before['savedAt'], datetime.datetime.now(datetime.timezone.utc), ttl, value, before['redisProbe'], before.get('probeTtlSeconds', 3600))
        result['bootChanged'] = before['bootId'] != pathlib.Path('/proc/sys/kernel/random/boot_id').read_text().strip()
        print(json.dumps(result, indent=2))
        print('Diagnostic only: baseline, Redis keys and database data preserved; restart not marked passed.')
        return 0
    for unit in ['docker.service', 'nginx.service', 'showtime-duckdns.timer', 'certbot.timer']:
        run(['systemctl', 'is-active', '--quiet', unit], 'Service/timer readiness')
    run(['systemctl', 'is-enabled', '--quiet', 'showtime-duckdns.service'], 'DNS boot service enabled check')
    if run(['systemctl', 'show', 'showtime-duckdns.service', '--property=Result', '--value'], 'DNS last execution check') != 'success':
        raise RuntimeError('DNS updater last execution was not successful.')
    dns = json.loads((ROOT / 'dns-verification.json').read_text())
    if not dns.get('dnsMatchesVm'):
        raise RuntimeError('DNS has not matched the current VM yet; wait/check updater without changing credentials.')
    state = {'bootId': pathlib.Path('/proc/sys/kernel/random/boot_id').read_text().strip(), 'images': {}}
    for service in ['postgres', 'redis', 'api']:
        cid = run(compose + ['ps', '-q', service], service + ' lookup')
        if not re.fullmatch(r'[a-f0-9]{12,64}', cid):
            raise RuntimeError('Expected exactly one running container per service.')
        fmt = '{"image":{{json .Image}},"running":{{json .State.Running}},"health":{{json .State.Health.Status}},"oom":{{json .State.OOMKilled}}}'
        actual = json.loads(run(['docker', 'container', 'inspect', '--format', fmt, cid], service + ' health'))
        if not actual.get('running') or actual.get('health') != 'healthy' or actual.get('oom'):
            raise RuntimeError('Data/API health or current OOM check failed.')
        state['images'][service] = actual['image']
    sql = snapshot_sql()
    result = run(compose + ['exec', '-T', 'postgres', 'sh', '-c',
        'PGPASSWORD="$APP_DB_PASSWORD" PGOPTIONS="-c timezone=UTC" psql -h 127.0.0.1 -U showtime_phase5_app -d showtime_phase5 -Atq -F "$2" -v ON_ERROR_STOP=1 -c "$1"',
        'phase5-snapshot', sql, '\t'], 'Database persistence snapshot')
    lines = [line.split('\t') for line in result.splitlines()]
    if not lines or lines[0] != ['target', 'true', 'ok']:
        raise RuntimeError('Persistence snapshot connected to the wrong database/user.')
    state['tables'] = {}
    for row in lines[1:]:
        if len(row) != 3 or row[0] not in TABLES or not row[1].isdigit() or not re.fullmatch(r'[a-f0-9]{32}', row[2]):
            raise RuntimeError('Database snapshot format invalid.')
        state['tables'][row[0]] = {'rows': int(row[1]), 'checksum': row[2]}
    if set(state['tables']) != set(TABLES):
        raise RuntimeError('Database table coverage incomplete.')
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    request = urllib.request.Request('http://metadata.google.internal/computeMetadata/v1/instance/network-interfaces/0/access-configs/0/external-ip', headers={'Metadata-Flavor': 'Google'})
    try:
        with opener.open(request, timeout=10) as response:
            state['ipFingerprint'] = hashlib.sha256(response.read(128).strip()).hexdigest()
    except Exception:
        raise RuntimeError('Current VM address check failed; no address printed.') from None
    if mode == 'rearm-expired':
        before = json.loads(baseline_file.read_text())
        value = run(compose + ['exec', '-T', 'redis', 'sh', '-c',
            'REDISCLI_AUTH="$REDIS_PASSWORD" redis-cli GET showtime:phase5:restart-proof'], 'Expired probe check')
        ttl = int(run(compose + ['exec', '-T', 'redis', 'sh', '-c',
            'REDISCLI_AUTH="$REDIS_PASSWORD" redis-cli TTL showtime:phase5:restart-proof'], 'Expired TTL check'))
        validate_expired_rearm(before, state, datetime.datetime.now(datetime.timezone.utc), ttl, value)
    if mode in ['baseline', 'rearm-expired']:
        probe = secrets.token_hex(16)
        answer = run(compose + ['exec', '-T', 'redis', 'sh', '-c',
            'REDISCLI_AUTH="$REDIS_PASSWORD" redis-cli SET showtime:phase5:restart-proof "$1" EX "$2" NX',
            'phase5-probe', probe, str(NEW_PROBE_TTL)], 'Bounded Redis persistence probe')
        if answer != 'OK':
            raise RuntimeError('A Redis probe already exists; preserve/review the current test.')
        time.sleep(2)
        state['redisProbe'] = probe
        state['probeTtlSeconds'] = NEW_PROBE_TTL
        state['savedAt'] = datetime.datetime.now(datetime.timezone.utc).isoformat()
        save_baseline(baseline_file, state, replace_expired=(mode == 'rearm-expired'))
        print('PASS: Restart baseline saved; database checksums and 24-hour Redis probe ready.')
        if mode == 'rearm-expired': print('Previous expired-test evidence archived; no app data reset.')
        print('Next: Stop then Start this same VM again; verify within 24 hours.')
        return 0
    before = json.loads(baseline_file.read_text())
    validate_after(before, state)
    probe = run(compose + ['exec', '-T', 'redis', 'sh', '-c',
        'REDISCLI_AUTH="$REDIS_PASSWORD" redis-cli GET showtime:phase5:restart-proof'], 'Redis persisted probe read')
    if probe != before['redisProbe']:
        raise RuntimeError('Redis persistence probe differs or expired. Investigate without flushing data.')
    boot_time = time.time() - float(pathlib.Path('/proc/uptime').read_text().split()[0])
    if datetime.datetime.fromisoformat(dns['updatedAt']).timestamp() < boot_time - 5:
        raise RuntimeError('No successful DNS update recorded in this boot yet.')
    host = (ROOT / 'private/https-host').read_text().strip()
    if not re.fullmatch(r'[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.duckdns\.org', host):
        raise RuntimeError('Invalid saved hostname.')
    payload = run(['curl', '--fail', '--silent', '--show-error', '--noproxy', '*', '--max-time', '20',
        '--resolve', host + ':443:127.0.0.1', 'https://' + host + '/health'], 'Post-restart trusted local HTTPS')
    if json.loads(payload).get('ok') is not True:
        raise RuntimeError('Post-restart API health failed.')
    receipt = {'bootChanged': True, 'postgresAll21TablesUnchanged': True, 'serviceImagesUnchanged': True,
        'redisProbePersisted': True, 'dnsUpdatedThisBoot': True, 'trustedLocalHttps': True,
        'externalIpChanged': before['ipFingerprint'] != state['ipFingerprint'],
        'externalMacHttpsPending': True, 'passed': True}
    (ROOT / 'restart-verification.json').write_text(json.dumps(receipt, indent=2) + '\n')
    print('PASS: New boot, PostgreSQL/Redis persistence, service health, DNS update and local HTTPS checked.')
    print('External IPv4 changed:', 'yes' if receipt['externalIpChanged'] else 'no (same address reassigned; rotation not exercised)')
    print('Next: verify public HTTPS from your Mac.')
    return 0


if __name__ == '__main__':
    try:
        raise SystemExit(main())
    except (RuntimeError, OSError, ValueError, KeyError) as error:
        print('FAIL: ' + (str(error) if isinstance(error, RuntimeError) else
              'Local restart evidence could not be read; preserve data/settings.'), file=sys.stderr)
        raise SystemExit(1)
