#!/usr/bin/env bash
# VM-only: pull/pin official data images, start isolated data services, check auth.
# Never resets volumes, rotates credentials, migrates or seeds the database.
set -euo pipefail
umask 077
target=/opt/showtime-phase5
if [[ "$EUID" -ne 0 || ! -s "$target/private/compose.env" || ! -s "$target/compose.yaml" ]]; then
  echo 'FAIL: Run with sudo on the prepared Phase 5 VM.' >&2
  exit 1
fi
exec 9>"$target/.prepare.lock"
flock -x 9
if [[ "$(readlink -f -- "${BASH_SOURCE[0]}")" != "$target/start-data.sh" ]]; then
  install -m 0700 "${BASH_SOURCE[0]}" "$target/start-data.sh"
fi
python3 - "$target" <<'PY'
import datetime, hashlib, json, os, pathlib, re, subprocess, sys

def official_pin(name, digests):
    if not isinstance(digests, list):
        raise RuntimeError('Official image digests were missing.')
    pattern = re.compile(r'^(?:docker\.io/library/)?' + re.escape(name) + r'@(sha256:[a-f0-9]{64})$')
    matches = {m.group(1) for item in digests if isinstance(item, str) and (m := pattern.fullmatch(item))}
    if len(matches) != 1:
        raise RuntimeError('Official image digest was missing or ambiguous.')
    return name + '@' + matches.pop()

def validate_reference(name, ref):
    version = {'postgres': '16-bookworm', 'redis': '7-alpine'}[name]
    if not re.fullmatch(re.escape(name) + r'(?::' + re.escape(version) + r'|@sha256:[a-f0-9]{64})', ref):
        raise RuntimeError('Unexpected data image reference; review settings without replacing credentials.')

def main():
    os.umask(0o077)
    root = pathlib.Path(sys.argv[1])
    compose = ['docker', 'compose', '--env-file', str(root / 'private/compose.env'), '-f', str(root / 'compose.yaml')]
    receipt = {'startedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
               'images': {}, 'passed': False, 'migrationRun': False, 'seedRun': False}
    log_path = root / 'private/data-setup.log'
    with log_path.open('w') as log:
        log_path.chmod(0o600)
        def run(args, step, allowed_codes=(0,), combined=False):
            try:
                result = subprocess.run(args, cwd=root, capture_output=True, text=True, timeout=600)
            except (OSError, subprocess.TimeoutExpired):
                raise RuntimeError(step + ' could not complete; inspect VM state privately.') from None
            log.write(result.stdout + '\n' + result.stderr + '\n')
            log.flush()
            if result.returncode not in allowed_codes:
                raise RuntimeError(step + ' failed; private diagnostic log retained on VM.')
            return (result.stdout + result.stderr if combined else result.stdout).strip()
        try:
            run(compose + ['config', '--quiet'], 'Compose configuration validation')
            env_file = root / 'private/compose.env'
            original = env_file.read_text()
            settings = dict(line.split('=', 1) for line in original.splitlines() if line and not line.startswith('#'))
            pins = {}
            for name, key in [('postgres', 'POSTGRES_IMAGE'), ('redis', 'REDIS_IMAGE')]:
                ref = settings.get(key, '')
                validate_reference(name, ref)
                print('Pulling official ' + name + ' image...', flush=True)
                run(['docker', 'pull', '--platform', 'linux/amd64', '--quiet', ref], name + ' image pull')
                digests = json.loads(run(['docker', 'image', 'inspect', '--format', '{{json .RepoDigests}}', ref], name + ' digest inspection'))
                pin = official_pin(name, digests)
                platform = run(['docker', 'image', 'inspect', '--format', '{{.Os}}/{{.Architecture}}', pin], name + ' platform inspection')
                if platform != 'linux/amd64':
                    raise RuntimeError('Data image platform mismatch.')
                image_id = run(['docker', 'image', 'inspect', '--format', '{{.Id}}', pin], name + ' identity inspection')
                if not re.fullmatch(r'sha256:[a-f0-9]{64}', image_id):
                    raise RuntimeError('Data image identity was missing.')
                pins[key] = pin
                receipt['images'][name] = {'reference': pin, 'imageId': image_id, 'platform': platform}
            if env_file.read_text() != original:
                raise RuntimeError('Private configuration changed during image pull; refusing overwrite.')
            updated = '\n'.join(key + '=' + pins.get(key, value) for key, value in settings.items()) + '\n'
            temporary = root / 'private/.compose.env.pinned'
            temporary.write_text(updated)
            temporary.chmod(0o600)
            os.replace(temporary, env_file)
            print('Starting PostgreSQL and Redis; waiting for health checks...', flush=True)
            run(compose + ['up', '-d', '--wait', '--wait-timeout', '180', 'postgres', 'redis'], 'Data services startup/health')
            sql = ("SELECT current_database() = 'showtime_phase5' AND current_user = 'showtime_phase5_app' "
                   "AND NOT rolsuper AND NOT rolcreatedb AND NOT rolcreaterole AND NOT rolreplication AND NOT rolbypassrls "
                   "AND pg_get_userbyid((SELECT datdba FROM pg_database WHERE datname = current_database())) = current_user "
                   "FROM pg_roles WHERE rolname = current_user")
            result = run(compose + ['exec', '-T', 'postgres', 'sh', '-c',
                'PGPASSWORD="$APP_DB_PASSWORD" psql -h 127.0.0.1 -U showtime_phase5_app -d showtime_phase5 -At -v ON_ERROR_STOP=1 -c "$1"',
                'phase5-role-check', sql], 'Dedicated app password/role check')
            if result != 't':
                raise RuntimeError('Database app role/ownership check failed; do not reset data.')
            pong = run(compose + ['exec', '-T', 'redis', 'sh', '-c',
                'REDISCLI_AUTH="$REDIS_PASSWORD" redis-cli ping'], 'Authenticated Redis check')
            noauth = run(compose + ['exec', '-T', 'redis', 'redis-cli', 'ping'],
                         'Unauthenticated Redis check', allowed_codes=(0, 1), combined=True)
            if pong != 'PONG' or not noauth.startswith('NOAUTH'):
                raise RuntimeError('Redis authentication boundary check failed.')
            receipt.update({'postgresAppRoleChecked': True, 'redisAuthChecked': True, 'passed': True})
            print('PASS: PostgreSQL healthy; dedicated app login and restricted role checked.')
            print('PASS: Redis healthy; authenticated access works and unauthenticated access is blocked.')
            print('PASS: Phase 5 data services ready. No migration or demo seed run.')
        except (RuntimeError, ValueError, KeyError) as error:
            # Our fixed messages never include passwords or private registry aliases.
            receipt['error'] = str(error) if isinstance(error, RuntimeError) else 'Invalid local data-image/config response.'
            print('FAIL: ' + receipt['error'], file=sys.stderr)
            print('Preserve settings/volumes. Data services may be running; do not reset.', file=sys.stderr)
        finally:
            receipt['finishedAt'] = datetime.datetime.now(datetime.timezone.utc).isoformat()
            (root / 'data-verification.json').write_text(json.dumps(receipt, indent=2) + '\n')
    return 0 if receipt['passed'] else 1

if __name__ == '__main__':
    raise SystemExit(main())
PY
