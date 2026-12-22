#!/usr/bin/env bash
# VM-only configuration preparation. No image pull/service start/migration.
set -euo pipefail
umask 077
if [[ "$EUID" -ne 0 || ! -f /etc/os-release ]]; then
  echo 'FAIL: Run with sudo on the Ubuntu VM.' >&2
  exit 1
fi
. /etc/os-release
if [[ "$ID" != ubuntu || "$VERSION_ID" != 24.04 ]]; then
  echo 'FAIL: Expected the Ubuntu 24.04 Phase 5 VM.' >&2
  exit 1
fi
mode=${1:---new}
base=''
if [[ "$mode" == --existing ]]; then
  if [[ ! -d /opt/showtime-phase5/private ]]; then
    echo 'FAIL: Existing private settings required; use initial preparation first.' >&2
    exit 1
  fi
elif [[ "$mode" == --new ]]; then
  if ! IFS= read -r api_ref || [[ ! "$api_ref" =~ ^asia-south1-docker\.pkg\.dev/[a-z0-9-]+/showtime/api(:[A-Za-z0-9._-]+|@sha256:[a-f0-9]{64})$ ]]; then
    echo 'FAIL: Supply the previous private API image reference on stdin.' >&2
    exit 1
  fi
  base=${api_ref%/api[:@]*}
else
  echo 'FAIL: Expected --new or --existing.' >&2
  exit 1
fi
source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
target=/opt/showtime-phase5
install -d -m 0750 "$target"
exec 9>"$target/.prepare.lock"
flock -x 9
staging=''
trap 'if [[ -n "$staging" && -d "$staging" ]]; then rm -rf -- "$staging"; fi' EXIT
if [[ -e "$target/private" ]]; then
  for file in compose.env postgres.env redis.env api.env; do
    if [[ ! -s "$target/private/$file" ]]; then
      echo 'FAIL: Partial private settings exist. Preserve them and review; passwords not replaced.' >&2
      exit 1
    fi
  done
  echo 'Existing private settings preserved; credentials not rotated.'
else
  staging=$(mktemp -d "$target/.private.XXXXXXXX")
  PHASE5_REGISTRY_BASE="$base" python3 - "$staging" <<'PY'
import os, pathlib, secrets, sys
os.umask(0o077)
dest = pathlib.Path(sys.argv[1])
base = os.environ['PHASE5_REGISTRY_BASE']
admin_password, app_password, redis_password, jwt_secret = [secrets.token_hex(32) for _ in range(4)]
files = {
    'compose.env': f'''POSTGRES_IMAGE=postgres:16-bookworm
REDIS_IMAGE=redis:7-alpine
API_IMAGE={base}/api@sha256:2c0884cf83742ffc9df059d425ac38f4755f843719f64a2ae81c55d0cdf4b233
TOOLS_IMAGE={base}/api-tools@sha256:2e7c576f339f20dc76b615258465e18c31740b8922679d3a7fbc6b0280a7eb30
''',
    'postgres.env': f'''POSTGRES_USER=postgres
POSTGRES_DB=showtime_phase5
POSTGRES_PASSWORD={admin_password}
APP_DB_PASSWORD={app_password}
''',
    'redis.env': f'REDIS_PASSWORD={redis_password}\n',
    'api.env': f'''SHOWTIME_DEPLOYMENT=phase5
NODE_ENV=production
PORT=4000
DATABASE_URL=postgresql://showtime_phase5_app:{app_password}@postgres:5432/showtime_phase5?schema=public
REDIS_URL=redis://:{redis_password}@redis:6379
JWT_SECRET={jwt_secret}
JWT_EXPIRES_IN=15m
WEB_ORIGIN=https://showtime-web-frontend-gamma.vercel.app
ADMIN_ORIGIN=https://showtime-admin-gray.vercel.app
''',
}
for name, value in files.items():
    file = dest / name
    file.write_text(value)
    file.chmod(0o600)
PY
  mv -- "$staging" "$target/private"
  staging=''
fi
if [[ -e "$target/private/demo.env" && ! -s "$target/private/demo.env" ]]; then
  echo 'FAIL: Empty demo credential file exists; preserve and review it.' >&2
  exit 1
fi
if [[ ! -e "$target/private/demo.env" ]]; then
  python3 - "$target/private/demo.env" <<'DEMO_PY'
import os, pathlib, secrets, sys
os.umask(0o077)
file = pathlib.Path(sys.argv[1])
# Exclusive creation prevents replacing credentials on repeated preparation.
with file.open('x') as handle:
    handle.write('SHOWTIME_SEED=phase5-fresh\n')
    handle.write('DEMO_CUSTOMER_PASSWORD=' + secrets.token_hex(32) + '\n')
    handle.write('DEMO_ADMIN_PASSWORD=' + secrets.token_hex(32) + '\n')
file.chmod(0o600)
DEMO_PY
fi
install -m 0644 "$source_dir/compose.yaml" "$target/compose.yaml"
install -m 0644 "$source_dir/init-postgres.sql" "$target/init-postgres.sql"
install -m 0644 "$source_dir/seed.cjs" "$target/seed.cjs"
cd "$target"
docker compose --env-file private/compose.env -f compose.yaml --profile tools config --quiet
echo 'PASS: Phase 5 private settings prepared; Compose config valid.'
echo 'No image pulls, service startup or migrations performed. Passwords remain on VM.'
