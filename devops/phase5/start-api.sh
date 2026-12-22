#!/usr/bin/env bash
# Start only the digest-pinned API, bound to loopback. No public proxy/cutover.
set -euo pipefail
umask 077
target=/opt/showtime-phase5
if [[ "$EUID" -ne 0 || ! -s "$target/private/api.env" || ! -s "$target/seed.cjs" ]]; then
  echo 'FAIL: Run with sudo on the prepared/seeded Phase 5 VM.' >&2
  exit 1
fi
exec 9>"$target/.prepare.lock"
flock -x 9
source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
if [[ "$source_dir" != "$target" ]]; then
  install -m 0644 "$source_dir/compose.yaml" "$target/compose.yaml"
  install -m 0700 "${BASH_SOURCE[0]}" "$target/start-api.sh"
fi
python3 - "$target" <<'PY'
import datetime, json, os, pathlib, re, subprocess, sys, time, urllib.request, uuid

def validate_state(state):
    accepted = {'sha256:7b1631b90ede77ffff558d95623810b1a32625628be89ded223baaf97684310c',
                'sha256:2c0884cf83742ffc9df059d425ac38f4755f843719f64a2ae81c55d0cdf4b233'}
    if state.get('imageId') not in accepted or state.get('user') != 'node':
        raise RuntimeError('API identity/user differs from the reviewed artifact.')
    if state.get('status') != 'running' or state.get('health') != 'healthy' or state.get('oom') or state.get('restarts') != 0:
        raise RuntimeError('API health/restart/OOM check failed; review before increasing resources.')
    ports = state.get('ports') or {}
    expected = [{'HostIp': '127.0.0.1', 'HostPort': '4000'}]
    if ports.get('4000/tcp') != expected or any(value for key, value in ports.items() if key != '4000/tcp'):
        raise RuntimeError('API must publish only loopback port 4000.')

def check_fixture(get):
    if get('/health').get('ok') is not True:
        raise RuntimeError('API health response invalid.')
    movies = get('/api/movies?bookable=true').get('movies', [])
    events = get('/api/events?bookable=true').get('events', [])
    marker = '55555555-5555-4555-8555-000000000001'
    if not isinstance(movies, list) or not isinstance(events, list) or len(movies) < 3 or len(events) < 2 or not any(isinstance(movie, dict) and movie.get('id') == marker for movie in movies):
        raise RuntimeError('Expected seeded bookable catalog missing. Preserve data; check schedules/database.')
    shows = get('/api/movies/' + marker + '/shows').get('shows', [])
    if not shows:
        raise RuntimeError('Future movie shows missing; do not reset fixture data.')
    try:
        show_id = str(uuid.UUID(shows[0]['id']))
    except (ValueError, KeyError, TypeError):
        raise RuntimeError('Invalid show response.') from None
    seatmap = get('/api/shows/' + show_id + '/seatmap')
    seats = seatmap.get('seats', [])
    if len(seats) != 24 or seatmap.get('show', {}).get('id') != show_id:
        raise RuntimeError('Database/Redis seat-map read did not return the expected fixture.')
    return {'bookableMovies': len(movies), 'bookableEvents': len(events), 'futureShowsForMarker': len(shows), 'seatCount': len(seats)}

def main():
    os.umask(0o077)
    root = pathlib.Path(sys.argv[1])
    compose = ['docker', 'compose', '--env-file', str(root / 'private/compose.env'), '-f', str(root / 'compose.yaml'), '--profile', 'application']
    receipt = {'startedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'passed': False,
               'scope': 'Loopback startup/read smoke only, not public HTTPS, browser, load or recovery acceptance.'}
    log_path = root / 'private/api-startup.log'
    with log_path.open('w') as log:
        log_path.chmod(0o600)
        def run(args, step):
            try:
                result = subprocess.run(args, cwd=root, capture_output=True, text=True, timeout=300)
            except (OSError, subprocess.TimeoutExpired):
                raise RuntimeError(step + ' could not complete.') from None
            log.write(result.stdout + '\n' + result.stderr + '\n'); log.flush()
            if result.returncode:
                raise RuntimeError(step + ' failed. Private diagnostics retained; preserve data.')
            return result.stdout.strip()
        try:
            run(compose + ['config', '--quiet'], 'Compose validation')
            print('Starting loopback API using the existing verified image...', flush=True)
            run(compose + ['up', '-d', '--no-deps', '--pull', 'never', '--wait', '--wait-timeout', '180', 'api'], 'API startup/health')
            cid = run(compose + ['ps', '-q', 'api'], 'API container lookup')
            if not re.fullmatch(r'[a-f0-9]{12,64}', cid):
                raise RuntimeError('API container lookup was not unique.')
            fmt = ('{"imageId":{{json .Image}},"user":{{json .Config.User}},"status":{{json .State.Status}},'
                   '"health":{{json .State.Health.Status}},"oom":{{json .State.OOMKilled}},'
                   '"restarts":{{json .RestartCount}},"ports":{{json .NetworkSettings.Ports}}}')
            def inspect():
                return json.loads(run(['docker', 'container', 'inspect', '--format', fmt, cid], 'API runtime check'))
            validate_state(inspect())
            timings = []
            session_id = str(uuid.uuid4())
            # Fixed loopback URLs; no public requests, bookings, emails or payments.
            opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
            def get(route):
                before = time.monotonic()
                request = urllib.request.Request('http://127.0.0.1:4000' + route, headers={'X-Session-Id': session_id})
                try:
                    with opener.open(request, timeout=20) as response:
                        result = json.load(response)
                except Exception:
                    raise RuntimeError('Loopback API read failed; inspect private API diagnostics.') from None
                if not isinstance(result, dict):
                    raise RuntimeError('Unexpected loopback API response shape.')
                timings.append(round((time.monotonic() - before) * 1000, 1))
                return result
            receipt['fixtureReads'] = check_fixture(get)
            receipt['requestLatenciesMs'] = timings
            time.sleep(2)
            state = inspect(); validate_state(state)
            receipt['runtime'] = state
            stats = json.loads(run(['docker', 'stats', '--no-stream', '--format', '{{json .}}', cid], 'API memory snapshot'))
            receipt['apiStats'] = {key: stats.get(key) for key in ['MemUsage', 'MemPerc', 'CPUPerc']}
            mem = dict(line.split(':', 1) for line in pathlib.Path('/proc/meminfo').read_text().splitlines())
            receipt['hostMemoryKiB'] = {key: int(mem[key].strip().split()[0]) for key in ['MemTotal', 'MemAvailable', 'SwapTotal', 'SwapFree']}
            receipt['passed'] = True
            print('PASS: Loopback API reads seeded movies, events, shows and database/Redis seat map.')
            print('PASS: API is loopback-only; startup health has no restart/OOM evidence.')
            print('Memory snapshot:', json.dumps(receipt['apiStats']))
            print('PASS: Phase 5 local backend smoke checked. HTTPS/Vercel and load/recovery checks remain.')
        except (RuntimeError, ValueError, KeyError, OSError) as error:
            receipt['error'] = str(error) if isinstance(error, RuntimeError) else 'Local runtime response/settings could not be read.'
            print('FAIL: ' + receipt['error'], file=sys.stderr)
            print('API/data may be running. Preserve volumes/settings; do not reset.', file=sys.stderr)
        finally:
            receipt['finishedAt'] = datetime.datetime.now(datetime.timezone.utc).isoformat()
            (root / 'api-verification.json').write_text(json.dumps(receipt, indent=2) + '\n')
    return 0 if receipt['passed'] else 1

if __name__ == '__main__':
    raise SystemExit(main())
PY
