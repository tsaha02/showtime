#!/usr/bin/env bash
# Run on the VM. Read one private image reference from stdin; never print it.
# Default: manifest access. --pull-api downloads; --verify-local-api does not.
# No mode starts API/database services or runs migrations.
# --pull-tools also runs a no-network Prisma CLI smoke container, not a migration.
set -euo pipefail

validate_api_identity() {
  # Frozen Phase 4 receipt links this config ID to this platform manifest.
  # Classic Docker reports the config ID; containerd can report the manifest ID.
  local config_id='sha256:7b1631b90ede77ffff558d95623810b1a32625628be89ded223baaf97684310c'
  local manifest_id='sha256:2c0884cf83742ffc9df059d425ac38f4755f843719f64a2ae81c55d0cdf4b233'
  [[ "$2" == linux/amd64 && ( "$1" == "$config_id" || "$1" == "$manifest_id" ) ]]
}

validate_tools_identity() {
  # Reviewed scan/publication link in devops/phase5-tools-verification.json.
  local config_id='sha256:b955ce4f71f0e9169a187d53da2008a950cc6ea9c2abee29402a9b857ae1cbbc'
  local manifest_id='sha256:2e7c576f339f20dc76b615258465e18c31740b8922679d3a7fbc6b0280a7eb30'
  [[ "$2" == linux/amd64 && ( "$1" == "$config_id" || "$1" == "$manifest_id" ) ]]
}

read_image_reference() {
  local requested_mode=$1
  if ! IFS= read -r image || [[ -z "$image" ]]; then
    echo 'FAIL: Image reference missing. Set the private image variable again on your Mac.' >&2
    return 1
  fi
  if [[ ! "$image" =~ ^asia-south1-docker\.pkg\.dev/[a-z0-9-]+/showtime/[a-z0-9._/-]+(:[A-Za-z0-9._-]+|@sha256:[a-f0-9]{64})$ ]]; then
    echo 'FAIL: Expected a tagged or digest-qualified image in the existing Mumbai showtime repository.' >&2
    return 1
  fi
  if [[ "$requested_mode" == --pull-tools ]]; then
    if [[ ! "$image" =~ ^asia-south1-docker\.pkg\.dev/[a-z0-9-]+/showtime/api(:[A-Za-z0-9._-]+|@sha256:[a-f0-9]{64})$ ]]; then
      echo 'FAIL: Expected the original private API image reference to derive the tools destination.' >&2
      return 1
    fi
    # Read input before deriving the reviewed digest-pinned tools reference.
    image="${image%/api[:@]*}/api-tools@sha256:2e7c576f339f20dc76b615258465e18c31740b8922679d3a7fbc6b0280a7eb30"
  fi
  return 0
}

# Permit isolated identity-guard tests without running cloud/Docker commands.
if [[ "${BASH_SOURCE[0]}" != "$0" ]]; then
  return 0
fi

verify_local_api() {
  local actual_id actual_platform
  if ! actual_id=$(docker image inspect --format '{{.Id}}' "$image" 2>/dev/null) ||
     ! actual_platform=$(docker image inspect --format '{{.Os}}/{{.Architecture}}' "$image" 2>/dev/null); then
    echo 'FAIL: Local API image inspection failed.' >&2
    return 1
  fi
  if ! validate_api_identity "$actual_id" "$actual_platform"; then
    echo 'FAIL: Local API identity/platform does not match the frozen Phase 4 receipt. Do not deploy it.' >&2
    return 1
  fi
  echo 'PASS: Local API identity and linux/amd64 platform match the Phase 4 receipt.'
}

verify_local_tools() {
  local actual_id actual_platform
  if ! actual_id=$(docker image inspect --format '{{.Id}}' "$image" 2>/dev/null) ||
     ! actual_platform=$(docker image inspect --format '{{.Os}}/{{.Architecture}}' "$image" 2>/dev/null); then
    echo 'FAIL: Local tools inspection failed.' >&2
    return 1
  fi
  if ! validate_tools_identity "$actual_id" "$actual_platform"; then
    echo 'FAIL: Tools identity/platform does not match the reviewed publication receipt.' >&2
    return 1
  fi
  if ! docker run --rm --network none --entrypoint node "$image" \
      /app/node_modules/prisma/build/index.js --version >"$registry_config/tools-check" 2>&1; then
    echo 'FAIL: Prisma CLI smoke check failed on VM. No migration attempted.' >&2
    return 1
  fi
  echo 'PASS: VM tools identity/platform match; Prisma CLI runs without database access.'
}

umask 077
if [[ "$EUID" -ne 0 ]]; then
  echo 'Run with sudo on the VM.' >&2
  exit 1
fi
mode=${1:---manifest-only}
if [[ "$mode" != --manifest-only && "$mode" != --pull-api && "$mode" != --verify-local-api && "$mode" != --pull-tools ]]; then
  echo 'Usage: check-phase5-registry.sh [--manifest-only|--pull-api|--verify-local-api|--pull-tools]' >&2
  exit 1
fi
read_image_reference "$mode"
if [[ "$mode" == --verify-local-api ]]; then
  verify_local_api
  echo 'No download, registry login or application startup performed.'
  exit 0
fi
registry_config=$(mktemp -d /tmp/showtime-registry-check.XXXXXXXX)
trap 'rm -rf -- "$registry_config"' EXIT
export DOCKER_CONFIG="$registry_config"

# Attached VM identity; no downloaded keys or human gcloud login.
# Token stays in a pipe. Do not enable shell tracing.
if ! curl --fail --silent --show-error --connect-timeout 10 --max-time 30 \
  --noproxy '*' -H 'Metadata-Flavor: Google' \
  http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token \
  | python3 -c 'import json,sys; print(json.load(sys.stdin)["access_token"])' \
  | docker login -u oauth2accesstoken --password-stdin \
      asia-south1-docker.pkg.dev >/dev/null 2>"$registry_config/login-error"; then
  echo 'FAIL: VM identity/token authentication check failed; no token printed.' >&2
  exit 1
fi
if ! docker manifest inspect "$image" >/dev/null 2>"$registry_config/manifest-error"; then
  echo 'FAIL: Registry manifest read failed. Review private image reference and repository Reader grant.' >&2
  exit 1
fi
echo 'PASS: VM identity can read the requested private image manifest.'
if [[ "$mode" == --pull-api || "$mode" == --pull-tools ]]; then
  echo 'Downloading the pinned linux/amd64 image; this may take a few minutes.'
  if ! docker pull --platform linux/amd64 "$image" >"$registry_config/pull-output" 2>&1; then
    echo 'FAIL: Image download failed. Check VM disk/network and registry access; private output suppressed.' >&2
    exit 1
  fi
  if [[ "$mode" == --pull-tools ]]; then
    verify_local_tools
  else
    verify_local_api
  fi
  echo 'Application not started. Temporary Docker credentials removed on exit.'
else
  echo 'No image layers downloaded. Temporary Docker credentials removed on exit.'
fi
