#!/usr/bin/env python3
"""Private-token DNS updater for the running demo VM; never starts cloud resources."""
import datetime
import importlib.util
import json
import os
import pathlib
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import urllib.parse
import urllib.request

spec = importlib.util.spec_from_file_location('phase5_http', pathlib.Path(__file__).with_name('prepare-http.py'))
http = importlib.util.module_from_spec(spec)
spec.loader.exec_module(http)
ROOT = pathlib.Path('/opt/showtime-phase5')


def normalize_token(value):
    token = value.strip()
    if not re.fullmatch(r'[A-Za-z0-9-]{20,128}', token):
        raise RuntimeError('DuckDNS token missing or invalid; enter it privately, not in chat.')
    return token


def save_token(file, token):
    if file.exists():
        if file.read_text().strip() != token:
            raise RuntimeError('A different token is already saved; review token rotation explicitly.')
        file.chmod(0o600)
        return
    with tempfile.NamedTemporaryFile(mode='w', dir=file.parent, delete=False) as handle:
        temporary = pathlib.Path(handle.name)
        handle.write(token + '\n')
    temporary.chmod(0o600)
    os.replace(temporary, file)


def unit_files():
    return {
        'showtime-duckdns.service': '''[Unit]
Description=Update ShowTime demo DuckDNS address
Wants=network-online.target
After=network-online.target
Before=nginx.service certbot.service

[Service]
Type=oneshot
User=root
UMask=0077
ExecStart=/usr/bin/python3 /opt/showtime-phase5/duckdns-update.py update
TimeoutStartSec=90
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
ReadWritePaths=/opt/showtime-phase5

[Install]
WantedBy=multi-user.target
''',
        'showtime-duckdns.timer': '''[Unit]
Description=Refresh ShowTime demo DNS while VM is running

[Timer]
OnBootSec=30s
OnUnitActiveSec=5min
AccuracySec=15s
Unit=showtime-duckdns.service

[Install]
WantedBy=timers.target
''',
    }


def update(host, token):
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    request = urllib.request.Request(
        'http://metadata.google.internal/computeMetadata/v1/instance/network-interfaces/0/access-configs/0/external-ip',
        headers={'Metadata-Flavor': 'Google'})
    try:
        with opener.open(request, timeout=10) as response:
            ip = response.read(128).decode().strip()
        # Validate public IPv4 shape without making assumptions about stale DNS.
        http.validate_dns(ip, {ip}, set())
        query = urllib.parse.urlencode({'domains': host.removesuffix('.duckdns.org'), 'token': token, 'ip': ip})
        with opener.open('https://www.duckdns.org/update?' + query, timeout=15) as response:
            accepted = response.read(128).decode().strip() == 'OK'
    except Exception:
        # Exception URLs can contain the token. Never print/store those URLs.
        raise RuntimeError('Private DuckDNS update could not complete. No token/URL logged.') from None
    if not accepted:
        raise RuntimeError('DuckDNS rejected the update. Check the private token and hostname ownership.')
    matches = False
    for _ in range(20):
        try:
            ips = {entry[4][0] for entry in socket.getaddrinfo(host, 443, socket.AF_INET, socket.SOCK_STREAM)}
            ipv6 = set()
            try:
                ipv6 = {entry[4][0] for entry in socket.getaddrinfo(host, 443, socket.AF_INET6, socket.SOCK_STREAM)}
            except socket.gaierror:
                pass
            http.validate_dns(ip, ips, ipv6)
            matches = True
            break
        except (socket.gaierror, RuntimeError):
            time.sleep(2)
    receipt = {'updatedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
               'providerAccepted': True, 'dnsMatchesVm': matches}
    (ROOT / 'dns-verification.json').write_text(json.dumps(receipt, indent=2) + '\n')
    if not matches:
        raise RuntimeError('Update accepted but DNS propagation/IPv6 check is pending; preserve settings.')


def main():
    os.umask(0o077)
    if sys.argv[1:] not in [['install'], ['update']]:
        raise RuntimeError('Expected install or update mode.')
    if os.geteuid() != 0 or not (ROOT / 'private/https-host').is_file():
        raise RuntimeError('Run with sudo on the configured Phase 5 VM.')
    host = http.normalize_hostname((ROOT / 'private/https-host').read_text())
    token_file = ROOT / 'private/duckdns-token'
    if sys.argv[1] == 'update':
        token = normalize_token(token_file.read_text())
        update(host, token)
        print('PASS: DuckDNS points to current VM IPv4; token hidden.')
        return 0
    token = normalize_token(sys.stdin.readline())
    if token_file.exists() and token_file.read_text().strip() != token:
        raise RuntimeError('Different saved token exists; review rotation before changing it.')
    # Validate provider access/DNS before retaining a candidate token or enabling units.
    print('Checking private DuckDNS token and current VM address...', flush=True)
    update(host, token)
    save_token(token_file, token)
    source = pathlib.Path(__file__).resolve()
    for file in [source, source.with_name('prepare-http.py')]:
        dest = ROOT / file.name
        if file != dest.resolve():
            shutil.copyfile(file, dest)
        dest.chmod(0o700)
    for name, content in unit_files().items():
        file = pathlib.Path('/etc/systemd/system') / name
        file.write_text(content); file.chmod(0o644)
    dropin = pathlib.Path('/etc/systemd/system/certbot.service.d/showtime-dns.conf')
    dropin.parent.mkdir(parents=True, exist_ok=True)
    dropin.write_text('[Unit]\nRequires=showtime-duckdns.service nginx.service\nAfter=showtime-duckdns.service nginx.service\n')
    dropin.chmod(0o644)
    log_file = ROOT / 'private/dns-automation.log'
    with log_file.open('w') as log:
        log_file.chmod(0o600)
        def run(args):
            result = subprocess.run(args, capture_output=True, text=True, timeout=120)
            log.write(result.stdout + '\n' + result.stderr + '\n'); log.flush()
            if result.returncode:
                raise RuntimeError('DNS/timer setup failed; partial setup retained. Inspect private service diagnostics.')
        run(['systemctl', 'daemon-reload'])
        run(['systemctl', 'enable', 'showtime-duckdns.service'])
        run(['systemctl', 'start', 'showtime-duckdns.service'])
        run(['systemctl', 'enable', '--now', 'showtime-duckdns.timer', 'certbot.timer'])
        for name in ['showtime-duckdns.service', 'showtime-duckdns.timer', 'certbot.timer']:
            run(['systemctl', 'is-enabled', '--quiet', name])
        for name in ['showtime-duckdns.timer', 'certbot.timer']:
            run(['systemctl', 'is-active', '--quiet', name])
    (ROOT / 'dns-automation.json').write_text(json.dumps({
        'configured': True, 'dnsBootServiceEnabled': True, 'dnsTimerActive': True,
        'certbotTimerActive': True, 'certbotOrderedAfterDns': True,
        'stopStartProofPending': True, 'tokenPrinted': False,
    }, indent=2) + '\n')
    print('PASS: DuckDNS update and boot/timer automation configured; Certbot timer active.')
    print('Stop/start persistence and public HTTPS proof are still pending.')
    return 0


if __name__ == '__main__':
    try:
        raise SystemExit(main())
    except (RuntimeError, OSError, ValueError, subprocess.TimeoutExpired) as error:
        print('FAIL: ' + (str(error) if isinstance(error, RuntimeError) else
              'Private DNS automation could not complete; preserve settings and inspect privately.'), file=sys.stderr)
        raise SystemExit(1)
