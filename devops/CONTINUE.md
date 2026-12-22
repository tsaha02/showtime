# Continue the ShowTime DevOps learning track

This repository is the durable handoff if chat history is lost. Never include
private settings, tokens or credentials in a new chat.

## Paste this into a new chat

> Continue my ShowTime DevOps track. Read AGENTS.md, devops/CONTINUE.md,
> devops/README.md, the tracker and latest devops/JOURNAL.md entries. Inspect
> the working tree and current PR state before choosing the next unfinished
> action. Explain the overall phase flow in everyday Bengali-English with
> more English technical words, using one ShowTime booking example. I prefer
> six hours daily toward 14 working days, with extra days for required checks.
> Keep deferred lessons deferred unless I resume them. I run learning and
> deployment commands unless I explicitly delegate them. Keep my secrets private.

## Current checkpoint: 22 December 2026, Asia/Kolkata

Learner now reports rearm, a fresh Stop/Start and restart verification passed,
then confirms public HTTPS /health works from Mac. Exact final receipt and IPv4
change boolean were not supplied; actual address rotation is not independently
established. Manual Stop/Start does not prove the six-hour automatic stop.

Latest learner confirmations: customer and admin Vercel settings/redeploys,
login, page refresh and logout/login work. Learner also reports the requested
customer booking -> My Bookings -> matching admin booking flow done. Browser
network evidence, payment mode and long-lived token refresh were not reviewed;
these confirmations do not establish every feature or browser policy.

22 December learner decision: defer remaining Phase 5 acceptance checks, save
the current deployment on its existing phase branch/PR, then start full mobile.
This is an implementation checkpoint and explicit pause, not phase completion
or verified production readiness. Do not require deferred checks before saving.
Immediate next action: review/stage explicit phase files, commit and push
devops/phase-5-vm; inspect/open its phase PR. Learner runs Git actions. Mobile
work follows saved checkpoint on its own branch, preserving full customer/admin
scope and the feature/dependency matrix. No old Render resource deletion.

When DevOps acceptance resumes, first pending action: two independent browser
sessions on the same show/seat
map: select an available seat in one, observe it held in the other without
refresh, then deselect and observe release. No payment needed. Actual WebSocket
transport still needs separate verification. Continue feature/provider,
permissions/session separation, audit, recovery/capacity/cost acceptance after
this check; Phase 5 remains open.

### Earlier Vercel cutover instructions

Previous next action: in the existing customer Vercel project's Production
environment, privately preserve old values, set VITE_API_URL to the new HTTPS
hostname plus /api and VITE_SOCKET_URL to the HTTPS origin without /api, then
redeploy Production and check the seeded catalog. Admin /api/admin configuration
follows. Browser login/refresh/logout, cookie restrictions, live Socket.IO,
full features/providers, current image audit, backup/restore, capacity and cost
checks remain pending; Phase 5 is not complete. No Vercel action by assistant.

### Earlier expired-probe recovery preparation

Previous next action: learner copies updated restart-check.py to VM /tmp and
runs rearm-expired. Supplied diagnostic: age 52270 seconds (~14h31m), legacy
one-hour window elapsed, TTL -2, no marker, boot changed. Expiry expected; no
Redis persistence pass or loss claim. Do not flush Redis/reseed/reset data.

Prepared explicit rearm-expired: rechecks current health, changed boot and
unchanged original DB/images; requires elapsed stored window and absent key.
Archives old baseline privately, creates only a dedicated 24-hour test marker
with NX, saves new baseline atomically. Ordinary baseline still refuses to
overwrite. Uses per-baseline TTL, default 3600 for legacy files; no app lock/
session TTL changes. Twenty-eight Python tests pass. Actual rearm not run by
assistant. After PASS, another Stop/Start and verify are required within 24h;
then external Mac HTTPS. All remaining phase gates unchanged.

### Earlier probe diagnosis preparation

Current blocker/next action: learner's restart verify first rejected unchanged
boot; after Stop/Start guidance now reports Redis persistence probe differs or
expired. Do not mark restart passed or infer Redis data loss. Known helper reaches
this Redis comparison only after changed-boot/unchanged DB+image checks, but no
independent VM receipt reviewed. Probe had one-hour TTL; elapsed age not supplied.
Next: copy updated restart-check.py and run diagnose. New read-only diagnostic
reports baseline age, TTL, marker-present/match and boot-change booleans only;
no values, keys, baseline or app data altered. Twenty-six Python tests pass.
If expired, plan a preserved-history fresh bounded probe and another actual
Stop/Start; do not silently overwrite baseline/flush Redis or waive persistence.

### Earlier cold-boot test instruction

Current next action: learner copies updated devops/phase5 to /tmp on VM and runs
sudo python3 /tmp/phase5/restart-check.py baseline. DNS automation install now
reported done; exact final PASS/safe receipt not supplied. New baseline helper
checks readiness/timers and saves root-only 21-table counts/checksums, service
image IDs, boot marker and a dedicated one-hour Redis probe. Installs itself
under /opt for post-restart use; no service restart/data reset/secret rotation.
Twenty-three Python tests pass; actual baseline execution pending.

After baseline PASS, guide learner through Stop then Start of this same VM and
run sudo python3 /opt/showtime-phase5/restart-check.py verify within one hour.
Requires changed boot, unchanged DB/image identities, Redis probe persistence,
healthy services/timers, successful DNS update this boot and trusted local HTTPS.
Then external Mac HTTPS check. It reports whether IPv4 really changed rather
than assuming rotation; manual Stop/Start does not prove six-hour automatic Stop.
Current image audit, Vercel/browser/full feature/provider, backup/restore/load/
capacity/cost and phase PR still pending. No completion claim.

### Earlier private DNS automation preparation

Current next action: learner copies updated devops/phase5 folder to VM /tmp,
privately reads DuckDNS token in a hidden Mac zsh prompt, pipes it over IAP to
sudo python3 /tmp/phase5/duckdns-update.py install, then unsets the Mac variable.
Never ask user to paste token/hostname/IP/project identifiers into chat.
Learner reports renewal trial done; exact final PASS/output not supplied.

Prepared updater validates token/provider before retention, stores secret 0600
under VM private directory, uses metadata current IPv4 and HTTPS DuckDNS API,
waits for A/no-AAAA match, installs boot oneshot + 5-minute timer, enables/checks
Certbot timer and orders renewal after DNS/Nginx. Safe receipts/logs contain no
token or update URL. Existing different token is not silently replaced.
Twenty Python tests pass (including mocked updater/token redaction/private-file
preservation); no real token/provider/systemd action by assistant. Actual install
still pending. Then verify stop/start DNS/HTTPS/data persistence before Vercel
cutover; image/browser/full feature/recovery/load/cost/PR gates remain.

### Earlier renewal rehearsal instruction

Current next action: learner runs Certbot renewal dry-run for showtime-phase5-api
against explicit Let's Encrypt staging endpoint, with deploy hooks requested;
then directly executes prepared renewal reload hook to verify its exit status.
Use existing VM, no image rebuild or Vercel changes. Learner reports TLS helper
done and public Mac HTTPS /health working; exact safe TLS receipt not supplied.
Treat external trusted HTTPS health as learner-reported, not full browser/app
acceptance. No need to repeat completed certificate issuance/activation.

Renewal/timer and stable-DNS startup automation are still unverified. Next after
renewal result: private DuckDNS token handling/automatic IP update and restart
path, then Vercel integrations. Current image audit, auth/browser/full booking/
WebSocket/provider checks, recovery/load/capacity/cost and phase PR remain.
Do not infer future automatic renewal from one dry-run or mark night complete.

### Earlier HTTPS activation preparation

Current next action: learner re-copies devops/phase5 to VM /tmp and runs
sudo python3 /tmp/phase5/activate-https.py. Learner reports done after explicit
certificate command; exact PASS/expiry/receipt not supplied. New activation
helper requires saved issuance receipt and rechecks actual certificate SAN/
expiry plus loopback API before changing only dedicated Nginx site.

Prepared TLS config uses TLS1.2/1.3, existing cert, canonical HTTP redirect with
challenge exception, preserved API paths, upgrade headers and no proxy cache.
Validates/reloads Nginx, trusted local curl probes (no insecure flag), reads
DB-backed catalog and Engine.IO polling handshake, prepares renewal reload hook;
rollback site/reload on failed activation/read checks. Safe tls-verification.json
records external/browser/WebSocket/renewal as pending. Fifteen Python guard/
template/command tests pass; no live Nginx/TLS action by assistant. Actual TLS
activation pending. Next external Mac HTTPS probe, then current image audit,
renewal/timer/DNS update automation, Vercel/browser/full features, recovery/load/
capacity/cost and phase PR. No night/phase completion claim.

### Earlier certificate request preparation

Current next action: learner copies updated devops/phase5 folder to VM /tmp and
runs `sudo python3 /tmp/phase5/issue-certificate.py --accept-terms` only on
accepting Let's Encrypt Subscriber Agreement (link/explanation in chat).
Learner reports done for HTTP helper and expected external Mac curl step;
exact response/safe VM receipt not supplied. Treat DNS/local/public HTTP
readiness as learner-reported, not assistant live verification.

Certificate helper prepared/tested only: explicit terms flag, saved private
hostname, recheck current metadata IP/DNS/no AAAA, Certbot webroot certonly,
fixed Let's Encrypt production CA, reuse unexpired certificate, no raw output,
SAN and expiry checks. Safe certificate receipt records pending TLS/renewal;
private diagnostics on VM. Ten Python DNS/certificate guard tests pass.
Actual CA issuance still pending. Nginx HTTPS activation, stable-DNS startup
automation, renewal/dry-run, current image audit, Vercel/browser/full features,
capacity/recovery/stop/cost/PR all remain pending. No phase completion claim.

### Earlier DNS/HTTP preparation

Current next action: learner privately sets PHASE5_API_HOST on Mac to full
created DuckDNS hostname, copies prepare-http.py to VM /tmp, runs with sudo
feeding that hostname on stdin, then probes the public HTTP challenge URL from
Mac. Learner confirms DuckDNS creation/current IPv4 update done (no hostname/IP
shared). Do not assume suggested name was available or inspect private IDs.

New HTTP bootstrap helper prepared only: hostname/config-injection validation,
DNS matches VM metadata external IPv4 (no raw IP printed), no AAAA; dedicated
Nginx challenge-only site, syntax/reload + local probe, preserve unrelated sites,
refuse hostname changes/HTTPS downgrade, rollback config on validation/activation
failure. Safe receipt http-verification.json; private hostname/diagnostics on VM.
Six DNS/hostname/template tests pass; no live DNS/HTTP check by assistant yet.
Public probe must return showtime-acme-ready before Certbot certificate step.
No TLS certificate/public API proxy/DNS automation configured by this helper.
Vercel/provider/browser/current-image/recovery/capacity/cost gates still pending.

### Earlier free-hostname selection

Current next action: learner creates a free DuckDNS hostname in their own
account, privately sets its IPv4 to the running VM's current external IPv4,
and reports only creation/update success. Learner explicitly chose no owned
domain/free hostname. Do not request hostname/token/IP, account email or project
IDs in chat. DuckDNS token will need private local handling for future updates;
no account creation/DNS update performed by assistant. No paid DNS/static IP.

Learner reports PASS from loopback API helper. Exact memory snapshot and safe
VM api-verification.json were not supplied, so record smoke as learner-reported,
not independently measured capacity. Expected helper checks health, seeded
movies/events/shows, DB+Redis seat map, loopback binding and no startup restart/
OOM. HTTPS/public proxy, Vercel integration, stable DNS update after stop/start,
current image audit, browser/full business acceptance and recovery/load/cost/PR
remain pending. Do not repeat completed startup or declare night target done.

### Earlier loopback API preparation

Current next action: learner re-copies devops/phase5 folder to /tmp/ on VM and
runs sudo /tmp/phase5/start-api.sh. Seed fixture PASS reported; summary/counts
not supplied. New application-profile API uses existing reviewed digest, non-root,
loopback 127.0.0.1:4000 only, bounded logs/256 MiB container/160 MiB V8 heap;
data internal network plus separate outbound bridge. No public proxy/URL change.

Prepared startup helper refreshes public Compose, starts API only without pulls/
data recreation, waits for health, checks image/user/loopback/restarts/OOM,
reads fixture movies/events/shows/24-seat map (DB+Redis), captures safe startup
memory/latency receipt at /opt/showtime-phase5/api-verification.json. Tested
syntax, synthetic startup guards/read-shapes and Compose ports/network/memory
configuration only; actual VM API execution pending. No resize, migration or
seed in this helper. Historical API scan/publication remains distinct from
current vulnerability audit before public acceptance. HTTPS, Vercel/browser
auth/live bookings, providers, capacity/load, persistence/recovery/stop checks
and phase PR remain pending. Do not declare backend/night target complete.

### Earlier demo fixture preparation

Current next action: learner re-copies devops/phase5 to /tmp/ on VM, runs updated
prepare-host.sh --existing (no private API input needed), then Compose tools
profile `run --rm --no-deps --pull never seed`. Learner reports migration PASS;
exact migration output/table inventory not supplied. Existing data credentials
and pinned image refs preserved; new private/demo.env creates strong distinct
customer/admin demo passwords once. Seed job uses read-only bound seed.cjs with
already verified tools image, no build/scan/upload needed for this public source.

Prepared guarded transactional offline fixture: empty-table check across all
21 app models, advisory lock, existing-marker/account validation, no deletes or
password reset on rerun. Fictional demo posters/catalog/events, 3 cities,
6 screens/144 seats, future schedules, sample past/guest bookings/reviews,
wallet ledger, coupons/food. Accounts demo@showtime.example and
admin@showtime.example, private passwords stay on VM. No real provider calls.
Seeded transactions do not prove business API/UI behaviour; provider config and
full working feature baseline remain unverified. Thirty-three tests plus
synthetic credential/no-overwrite/updated Compose config checks pass. Actual
VM seed/data counts still pending. API/HTTPS/Vercel/capacity/recovery follow.

### Earlier migration instruction

Current next action: learner executes existing guarded migration service on VM:
sudo docker compose --env-file /opt/showtime-phase5/private/compose.env
-f /opt/showtime-phase5/compose.yaml --profile tools run --rm --no-deps
--pull never migrate. Uses already downloaded pinned tools, no pull/rebuild.
Learner reports PASS from data startup/auth helper; exact safe VM data receipt
and official image digest values not supplied for independent review. Treat
Postgres/Redis startup/login boundaries as learner-reported. No repeat startup
needed. Migration guard restricts this job to isolated Phase 5 database/app role;
no reset/seed. Existing 12 migration directories define 21 application tables.
Actual migration success and table checks still pending. Fresh guarded demo
fixture, API/HTTPS/Vercel/capacity/recovery follow; no phase completion claim.

### Earlier data startup preparation

Current exact next action: copy devops/phase5/start-data.sh to VM
/tmp/showtime-start-data.sh and run it with sudo (no API reference needed).
Learner reports PASS after VM private settings preparation; raw receipt not
supplied. New startup helper prepared/syntax checked and simulated with fake
Docker responses only, not executed on actual VM. It validates official
Postgres/Redis refs, pulls linux/amd64, pins observed official digests in private
Compose env, starts only data services with health wait, checks app-role password/
ownership/non-superuser privileges and Redis authenticated/NOAUTH boundaries.
Preserves credentials/volumes; no migration or seed. Saves safe runtime receipt
and root-only diagnostic log on VM. Real image downloads/start/auth results,
data-image security audit, capacity/recovery and all API/Vercel checks pending.

### Earlier private settings preparation

Current next action: learner copies devops/phase5 directory recursively to VM
/tmp/ (result /tmp/phase5), then runs sudo /tmp/phase5/prepare-host.sh while
feeding existing private API reference on stdin. VM tools pull and Prisma smoke
now verified by learner's exact PASS output; temporary auth removed and app not
started. No repeat tools build/scan/upload/pull needed.

Prepared data-only Compose/guarded Postgres SQL and VM config generator under
devops/phase5. Separate project/volumes, internal network, no published ports,
fresh random super/app/Redis/JWT secrets, least-privilege app role, Redis auth,
bounded logs/memory. Private env files generated root-only under
/opt/showtime-phase5/private, preserved on reruns (partial settings block).
Git/build ignores exclude devops/phase5/private as extra protection. Generator
test used synthetic temporary settings only: secret consistency, 0600 files
and Docker Compose config validation pass. Bash/whitespace checks pass.
Preparation starts no containers/pulls/migrations. Actual VM preparation still
pending; data-service image digests/runtime checks follow. No capacity/recovery,
data seed, API/HTTPS or Vercel acceptance yet.

### Earlier VM tools pull helper fix

Latest blocker fixed locally: --pull-tools failed on VM at `image: unbound
variable` before registry login/pull because helper derived tools path before
reading stdin. Moved input read/validation/derivation into read_image_reference,
called in the correct order. Added regression tests with both tag/digest stdin,
empty stdin and wrong-package input. All 26 tests plus bash syntax/whitespace
checks pass. Next: learner re-copies corrected helper and reruns --pull-tools
using same private API variable. No image rebuild/rescan/republish needed;
this host helper is outside scanned image. No VM tools pull/smoke pass yet.

### Earlier publication and pending VM pull

Current next action: copy updated check-phase5-registry.sh to existing running
VM and run --pull-tools, passing the same private API reference on stdin.
It derives api-tools destination but pins the reviewed platform digest, uses
attached VM identity/temporary Docker auth, pulls linux/amd64, checks local
config-or-manifest identity/platform, then runs Prisma --version in a disposable
no-network smoke container. No database/API services or migration started.

Publication receipt reviewed after learner PASS:
2026-12-19T18-27-30-461Z-8e6362ae, uploadCompleted true, passed true,
interrupted false; config b955ce4f... linked to registry/platform manifest
sha256:2e7c576f339f20dc76b615258465e18c31740b8922679d3a7fbc6b0280a7eb30.
Safe summary recorded in devops/phase5-tools-verification.json. Twenty-three
unit tests and bash syntax check pass; VM tools pull/runtime CLI still pending.
After actual PASS, prepare isolated Compose/private settings/data initialization.
Do not rebuild/rescan/republish the passing artifact without a new reason.

### Earlier private-publication preparation

Current exact next action: learner runs
`node devops/scripts/publish-phase5-tools.cjs "$PHASE5_API_REF"` on Mac using
the same private API-reference variable. New helper prepared/tested only; no
upload by assistant. It validates latest passing scan/input hashes, tags exact
scanned image ID to api-tools in existing Mumbai/showtime repository with
config-digest-based version tag, pushes, then verifies remote manifest config
and unchanged tag. Suppresses private aliases/output; writes non-identifying
receipt in ignored devops/local/ci/phase5-tools-publications. No VM provisioning
or app startup. Existing Mac registry authentication is reused, not inspected.

Actual scan verified: 2026-12-19T18-24-48-648Z-1d45dac5, image/config
sha256:b955ce4f71f0e9169a187d53da2008a950cc6ea9c2abee29402a9b857ae1cbbc,
linux/amd64, HIGH 0 / CRITICAL 0, cleanup 0, not interrupted. Assistant re-evaluated
report and checked current input hashes against receipt. Twenty helper/guard
unit tests pass. This supersedes earlier failed 41/3 build; no findings ignored.
Publication, VM tools pull, database/Redis/API runtime and acceptance pending.

### Earlier failed tools scan and remediation

Current blocker/remediation: actual tools scan run
2026-12-19T18-14-38-334Z-5504ec77 failed HIGH 41 / CRITICAL 3, cleanup 0,
not interrupted. Assistant reviewed report: all findings Node packages, including
npm's bundled packages and app dev tooling; no reported Alpine findings.
Blocked image ID remains 2adf7451... and must not be published. Prepared lean
phase5-tooling target FROM runtime instead of full build/tooling: adds Prisma
CLI/@prisma closure, schema and migrations plus guarded runner; does not copy
the destructive general seed. Runtime dependencies retained for future guarded
demo seed. Build-time Prisma --version check added. No dependency versions,
lockfile, scan exclusions or severity gate changed. Fourteen unit tests and
whitespace check pass, but new Docker image is not built/tested/scanned yet.
Next: learner rebuilds phase5-tooling on Mac, then scans only if build succeeds.
Scanner now freezes current tag's immutable ID at run start (so new builds can
be scanned), exports by that ID and checks tag unchanged afterwards. Actual
new scan result required; no promise findings all removed until scan passes.

### Earlier scan preparation

Exact next action: learner runs `node devops/scripts/scan-phase5-tools.cjs` on
Mac from repo root. Learner confirmed PASS for the no-network tools smoke check
(x64/non-root/Prisma CLI/invalid-target guard). New scanner script is prepared,
not executed: exports only the fixed tools image ID from the successful build,
derives config digest from raw exported config bytes to avoid Docker-store ID
ambiguity, scans with the existing pinned Trivy image and requires OS+Node
coverage, non-EOL OS and zero HIGH/CRITICAL findings. No app rebuild or socket
mount. Reports under ignored devops/local/ci/phase5-tools-scans, with cleanup/
interruption status and input hashes; temporary archive removed afterwards.
Fourteen identity/migration/report-gate unit tests pass; no real scan result yet.
Do not publish until actual scan receipt reviewed. No DB/API started on VM.

### Earlier successful tools build

Latest evidence supersedes build blocker below: learner supplied successful
BuildKit export/name output for showtime-api-tools:phase5-amd64, written image
sha256:2adf7451dae868f232d595c3927cfdeaa1f3e279114758c384935d93fcfe9019.
Unchanged retry completed; no ETXTBSY root cause established or environment fix
claimed. Next: learner runs this tools image with no network and overridden
Node entrypoint to verify x64, non-root user, Prisma CLI and migration guard.
Then scan this exact tools image (not all old runtime images), record receipt,
and publish privately only on passing findings gate. No tools scan/push/run
against a database yet. Backend deployment and acceptance remain pending.

### Earlier failed build and retry instruction

Current blocker: learner's phase5-tooling Mac amd64 build failed during npm ci:
esbuild install.js validateBinaryVersion -> spawnSync esbuild ETXTBSY, Node
24.24.0. Deprecation warnings are not the terminating error. Exact environment/
emulation cause unproven; no lockfile/dependency downgrade, skipped install hooks
or cache/volume deletion performed. Next: one controlled retry of the unchanged
build with --progress=plain and a complete trailing dot. If terminal is waiting
at an unfinished backslash continuation, cancel that incomplete input first.
If error repeats, inspect emulation/install concurrency rather than repeating
blind retries. No successful tooling image build/scan/publication yet.

### Earlier tooling preparation

Current next action: learner build of local linux/amd64 tooling image, using
apps/api/Dockerfile target phase5-tooling and tag showtime-api-tools:phase5-amd64.
Learner reports done after corrected local-only API verification; exact final
PASS not pasted. Earlier supplied ID/platform already matches saved manifest.
Do not repeat registry login/pull. Migration runner migrate-phase5.cjs prepared:
explicit Phase 5 opt-in, dedicated postgres/showtime_phase5/app-role target,
no reset/seed, private diagnostic suppression. Nine identity/guard tests pass.
New tooling target runs as node; existing Phase 2 target and runtime preserved.
No build/scan/publication/run of this tooling image yet. Next after successful
Mac build: inspect/scan tools, publish privately, then isolated backend Compose,
private settings and guarded feature-ready fresh demo seed. No database or API
started on VM, no HTTPS/Vercel/capacity/recovery acceptance yet.

### Earlier image-verification correction

Latest correction: API pull succeeded but initial helper falsely rejected its
ID. Learner's safe projection shows ID sha256:2c0884cf83742ffc9df059d425ac38f4755f843719f64a2ae81c55d0cdf4b233,
platform linux/amd64. This exactly matches the API platformManifestDigest /
registryDigest in phase4-verification.json. Containerd-backed Docker can show
manifest ID where classic Docker showed config ID. Fixed identity guard accepts
only the two identities linked by that frozen receipt, with linux/amd64 required;
unrelated identities/platforms remain blocked. Four identity tests and bash
syntax check passed. Next: copy corrected check-phase5-registry.sh, run
--verify-local-api with the existing private input variable, and obtain PASS.
This mode needs no registry login/download and starts no containers. Do not
repeat the pull, rebuild or delete the matching image. VM Docker-store backend
itself has not been read back; image identity match is based on supplied values.

### Earlier registry checkpoint

Latest milestone: learner supplied PASS for private image manifest access via
attached VM identity, with no layers downloaded and temporary credentials
removed. VM was reported stopped during IAP port-22 failure; after guided Start
the learner reached remote bash, then recopied a missing /tmp check script.
Do not infer this proves the 6-hour timer caused the stop; no event audit yet.
Next: copy updated check-phase5-registry.sh and run --pull-api, privately feeding
the same API reference. New mode downloads linux/amd64 layers and compares image
ID/platform to the frozen Phase 4 receipt. Prepared/syntax checked only; no pull
or app runtime confirmed yet. Small cross-region image transfer may incur usage;
avoid repeat downloads without a reason. Backend Compose/tooling/data/HTTPS,
Vercel integration, capacity and recovery remain pending.

### Earlier access/install evidence (17 December)

Latest access check: learner reports `root` from an explicit IAP SSH remote
command `sudo -n whoami`. Remote command execution and passwordless sudo are
learner-confirmed. Interactive SSH reached the guest prompt but repeatedly
disconnected with Broken pipe; interactive stability remains unresolved.
Troubleshooter output reported reachable forward/return paths and zero issues
for permissions, VPC, VM status and boot. It also reported enabling Network
Management API; learner accepted Monitoring API enablement for status checks.
Do not repeat these checks or infer the disconnect cause. Next: learner reads
only saved scheduling.maxRunDuration and scheduling.instanceTerminationAction
using a filtered instances describe on their Mac, privately substituting project
ID. Expected duration 21600 seconds and action STOP; actual saved values and
automatic-stop behaviour remain unverified. No backend installed or deployed.

Follow-up: learner explicitly confirmed both expected readback values matched:
maxRunDuration 21600 seconds and instanceTerminationAction STOP. Saved settings
are learner-confirmed; actual automatic-stop behaviour is still untested. Next:
get non-identifying OS/architecture/RAM/root-disk values through the working
remote-command SSH path before selecting installation commands. Do not repeat
the completed sudo or scheduling readback.

Hardware readback received: x86_64, Ubuntu 24.04.5 LTS, 953 MiB RAM,
469 MiB available, no swap, root filesystem 29 GB with 26 GB available.
This is not an application capacity pass. Docker installer prepared at
devops/scripts/install-phase5-docker.sh (bash syntax check passed). Next:
learner copies this script to the existing VM through IAP and executes it with
sudo, then supplies final PASS/version results or a redacted error. Installation
has not been run by the assistant; interactive SSH disconnect remains unresolved.

Subsequent learner reports: script copy reached 100%, installation completed,
and the grouped hello-world/Compose-version check completed after the expected
outputs were specified. Treat Docker runtime/Compose as learner-confirmed;
exact version output was not supplied. Initial remote execution failed because
the script was absent; copying it resolved that reported step. Next: install
host Nginx/Certbot and verify nginx -t, then prepare isolated backend Compose,
tools image and guarded fresh demo data. No app runtime, HTTPS or cutover yet.

Learner then reports host Nginx/Certbot installation/config test done (raw result
not supplied). Next: private registry manifest-access check via prepared
devops/scripts/check-phase5-registry.sh. It uses attached VM identity, accepts
the image reference privately on stdin, suppresses identifiers/token output,
and removes its temporary Docker credentials. Syntax checked only; learner
execution/access proof pending. It does not pull image layers or establish
runtime image identity. Backend Compose/data/tooling remain to be prepared.

### Earlier setup evidence (11 December)

**Latest steering: resume DevOps planning for a working backend before mobile.**
The earlier mobile-first hold is superseded. Current focus is Phase 5 milestone
2: VM access/readback. Learner explicitly confirms Free Trial account, first VM/boot disk
on this billing account, 30 GB Standard Persistent Disk and corrected total
form quote USD 6.11/month. Earlier screenshot with Balanced disk/USD 9.11 was
corrected per learner confirmation. Learner now confirms Done after the Create
instruction. Subsequent screenshot shows successful Ubuntu shell login on
showtime-phase5-vm after the guided IAP SSH command. Command invocation itself
is not shown. Learner reports completing the four OS/hardware read-only commands;
outputs/values were not supplied for review. Sudo/scheduling readback remains.
Do not create
a duplicate VM or repeat the established login unnecessarily.
These are form quotes, not actual bills or verified Free Tier benefits.
Learner confirmed selecting No backups on the new-VM form. Prior shared usage
is learner-reported as none; no account/config inventory or actual billing audit.
Network milestone: learner first reported only default in the VPC list, then
supplied a screenshot showing showtime-phase5-vpc created: Custom mode,
one subnet, MTU 1460, zero listed firewall rules. Subnet name/region/range and
effective inherited firewall policy are not independently shown by that crop.
Learner subsequently confirmed saving the instructed VM network-interface
settings with Standard us-central1 tier and ephemeral external IPv4. This is
learner confirmation, not a runtime check. Learner also confirmed creating
both instructed tag-scoped firewall rules: showtime-phase5-allow-iap-ssh
(IAP 35.235.240.0/20 -> TCP 22) and showtime-phase5-allow-web (0.0.0.0/0 ->
TCP 80,443), targeting showtime-phase5 in the new VPC. Rule details/effective
reachability are not independently audited. Learner confirmed creating the
showtime-phase5-vm service account following instructions to leave project roles
and optional principal grants empty. Repository grant screenshot showed resource
showtime and Artifact Registry Reader selected; principal was redacted. Learner
then confirmed Save. Learner explicitly confirmed selecting the dedicated
identity and Allow full access to all Cloud APIs on the VM form. Latest screenshot
shows Control VM access through IAM permissions checked (OS Login selected);
Require 2-Step Verification unchecked. No full IAM audit or image-pull/login proof.
Learner also confirmed the instructed Ops Agent automatic-install opt-out.
Learner confirmed saving Compute OS Admin Login and IAP-secured Tunnel User
for their own human account, then confirmed the instructed Service Account
User grant on the dedicated VM service account. These are learner confirmations,
not an effective-permission audit or successful login. No private principal
identifiers recorded. Learner privately matched the intended project ID against
the VM project and reports disabling billing for the other two mistakenly
created, empty projects, retaining the matched one. No IDs recorded, independent
inventory/disable audit or permanent project-deletion proof; do not repeat cleanup.
Learner confirmed saving the instructed project-scoped INR 200 monthly alerts
budget, actual thresholds 50/90/100 percent, email enabled, Promotions excluded
and Free tier included. Receipt/settings not independently inspected; alerts
are not a hard cap. Billing type, first-VM status and corrected quote are now
learner-confirmed. Runtime-option location resolved by learner: Machine
configuration, not the Advanced pane used in the earlier navigation. Learner
explicitly confirms Standard provisioning and By hours = 6 time limit selected.
Advanced screenshot also verifies Don't use a reservation, Google-managed
encryption and 30 GB Standard disk/USD 6.11 form total. After final Stop/checklist
instructions and OS Login recheck, learner confirmed Done after Create. Next:
use the open VM shell for read-only OS/architecture/RAM/root-disk checks, then
verify saved scheduling/Stop policy before installation. Screenshot confirms
shell login; saved scheduling, actual automatic stop and VM hardware remain
unverified. Any applicable external-user
role requirement remains to be resolved if encountered in access checks.
New cost requirement: maximum INR 500/month out of pocket, ideally INR 200-300
or less, including taxes/retained resources, assessed without trial credit.
Standard USD 300 trial credit lasts 90 days from signup, not indefinitely;
actual expiry remains private/unverified; account type is learner-confirmed Free Trial. No paid upgrade or
shutdown automation executed. Earlier INR 10,000 alert amount is superseded
by learner-confirmed INR 200 revision. Branch devops/phase-5-vm is at fef20bf;
uncommitted phase-end docs/plan/cost-policy changes remain preserved.
Do not discard or mix them into mobile work.

Agreed order: complete Phase 5's backend-only GCP deployment with existing
customer/admin frontends staying on Vercel, including after GCP learning.
Verify HTTPS, both Vercel integrations, database-backed customer/admin
features, sessions/live updates, persistence/recovery and small-VM cost/capacity.
Then pause before Phase 6 for full Android customer AND admin parity; resume
Phase 6-13 afterwards. MOBILE_PLAN.md is the mobile scope/evidence reference.
Cloud SQL/GKE are not prerequisites for the Phase 5 API. All learning checks
remain; an API health response alone is not the mobile-readiness gate.

Learner confirmed fresh demo data is acceptable and reports Render PostgreSQL
status "Expired / Suspended". This is learner-reported, not a direct cloud
inventory or proof of the exact cause of HTTP 500. Use a new guarded Phase 5
demo database; no old Render import is required for this demo and no migration
success is implied. No old deployment/data deletion has occurred or is needed
to obtain a working new API. Retain old deployments for now; review any early
cleanup only after new acceptance, data-retention and recovery decisions.

Mobile remains planned: a new React Native Android app in this repo with
full existing working customer AND admin features and interactive native UI.
Learner explicitly rejected the earlier 2-5 hour focused-MVP scope and accepts
a full day or more if required; do not promise full parity within a day. No existing
React Native/Expo app was found; web/API/admin/shared code exists. Learner
chose Android phone and a new app here. Existing API/domain types/booking
rules can be reused; native UI must be built. Implementation has not begun.
Use a separate mobile feature branch/worktree when starting code, retaining
this DevOps pause checkpoint. Learner wants the assistant to implement in
meaningful steps and requests an interactive HTML revision guide after the
app is finished, not at every step. Do not claim deployed/mobile behaviour
verified until actual device checks; do not store credentials.

Feasibility check: read-only requests to the already-public deployed API
returned /health HTTP 200 with ok true, but /api/movies?bookable=true HTTP
500. Backend integration/data readiness is therefore a first gate, not a
completed check. No error cause inferred and no booking/payment/email created.
Existing business endpoints/shared contracts are reused. Source inventory:
23 customer and 13 admin page files, not evidence all features currently work.
Audit feature-level parity and external-provider dependencies; native auth,
notifications/payment/location/sharing may need adapters/scoped extensions.
Native phone testing remains required; no mobile code/device proof yet.

Tonight's target is verified GCP backend/database/Redis through both existing
Vercel apps. Only say the night's target is complete after PHASE-5.md's
acceptance list passes; if blocked, state the remaining checks. Next work
block is full mobile, with final interactive HTML after actual completion.
Learner performs necessary Vercel URL/config changes; do not retire Vercel.

- Phase 0: setup/Git done, PR #1 merged; deeper learning deferred.
- Phase 1: implementation merged in PR #2 (d4a456b); Dockerfile lessons deferred.
- Phase 2: implementation/runtime checked, PR #3 merged (392b536). Main sync
  was verified before the Phase 3 branch. Preserve the existing local fixture.
- Phase 3: all four implementation acceptance milestones verified and
  [PR #4](https://github.com/tsaha02/showtime/pull/4) MERGED on 9 December.
  Final documentation head 0958a8e passed all six PR checks in
  [run 48318004139](https://github.com/tsaha02/showtime/actions/runs/48318004139).
  Merge commit: 45c11fc58cb8e9fe911e64a74c24acc6f4f4af00.
- [PR #14](https://github.com/tsaha02/showtime/pull/14) is MERGED on 10 December
  IST. Final PR head 15982bd passed all six checks in run 48385169085.
  Merge commit: fef20bf42f38fed2816720b5602a174a8618fba2.
- Learner switched to main and pulled. Read-only check verified local main,
  origin/main and live GitHub main all at fef20bf; tree was clean before this
  phase-boundary documentation update. Assistant performs no learner Git or
  deployment actions. Learner created devops/phase-5-vm at fef20bf; read-only
  verification confirms it is current, with phase-end guide/status edits
  carried onto it and still uncommitted.
- Main CI run 48387034144 passed all three jobs on fef20bf. Do not repeat Phase 4
  builds/scans/pushes/pulls or completed Phase 3 demonstrations.
- Phase 4 technical publication checks are verified: three linux/amd64
  candidates built/scanned (0 HIGH/CRITICAL each), uploaded and registry/pull
  identities matched. Reviewed actual safe receipts and their input hashes.
  Public historical identity evidence: devops/phase4-images.json and
  devops/phase4-verification.json; source revision remains 45c11fc because
  runtime inputs did not change in this phase. No new cloud app runtime.
- Repository setup/settings/helper/selected project/account were learner-
  confirmed; Permissions screenshot showed inherited Owner and service agent,
  no public principal visible. No complete IAM/account/billing audit claimed.
  Private IDs, URLs, credentials/config have not been inspected/recovered.
- Billing Reports was checked: learner supplied a screenshot with no service
  rows and a zero displayed total. Report filters/project are outside the crop;
  no current usage-free/balance claim. Recheck after reporting catches up.
- Phase 4 implementation/publication and Git workflow are merged. Billing
  reporting follow-up and learner foundation/guide recap remain; don't infer
  full understanding from acknowledgements. Phase 0/1 lessons remain deferred.
- Phase 5 network screenshot verified; IAM/firewall/form setup and VM Create
  learner-confirmed; Ubuntu shell login screenshot verified. Hardware/scheduling
  readback and deployment files/runtime remain pending.
  Learner prioritized minimum recurring cost for a negligible-traffic boss
  demo and selected US Free Tier region. PHASE-5.md supersedes the initial
  4 GB/Mumbai/Balanced/static-IP proposal with us-central1 e2-micro/1 GB/30 GB
  Standard and demo-hour ephemeral IP. Scoped access, data isolation and
  tooling-image requirements remain. Free Trial/first VM/Standard disk and
  USD 6.11 form quote plus INR 200 alerts are learner-confirmed, not billing proof.
  Capacity/runtime/stop-start/HTTPS checks are pending. Phases 6–13 unstarted.
  Vercel/Render and local fixtures stay intact.
- Phase-end map now shows PR #14 merged and retains all Phase 0–13 flows.
  Controls/offline behaviour and desktop/mobile layouts passed review. PDF
  revision 1.5 was regenerated and all 69 pages visually reviewed. These local
  documentation edits remain uncommitted on the current Phase 5 branch.

## Verified Phase 3 evidence

1. Local lint 5/5, typecheck 5/5, build 4/4 learner-reported; full isolated
   behaviour output supplied. Saved local baseline confirms tests/cleanup 0
   and all three runtime scans 0 HIGH/0 CRITICAL after remediation.
2. Type probe 13655c3 failed at the intended TS2322 in run 48296002453.
   Removing it in 82f39a6 produced full green in run 48296988821. Probe absent.
3. Learner configured main protection. Read-only API verified PR required,
   strict/up-to-date checks, all three exact CI contexts bound to GitHub
   Actions, enforce_admins true, solo approval count 0; force pushes,
   deletions and branch locking disabled. Assistant changed no settings.
4. Constraint demo 114d16a/run 48299550764 removed only the disposable CI
   database's unique seat index. Race assertion saw two commits and failed.
   Report: demo true, tests 1, cleanup 0, seven input hashes matched. Images
   skipped. Ready PR (isDraft false) was conflict-free but mergeStateStatus
   BLOCKED under the required checks. This proves actual merge blocking.
5. Learner pushed correction e8883db. Run 48304688293 fully passed. Downloaded
   normal-mode report: demo false, tests 0, cleanup 0, not interrupted, all
   seven public input hashes match current code. API/web/admin reports each
   show 0 HIGH/0 CRITICAL. These are dated package scans, not a full audit.

The workflow's temporary break setting is gone. Guarded negative-test support
remains default-off and checks target identity before any disposable index
change. No real migration/schema, Phase 2 data or cloud resource was changed.
Dependabot weekly npm/Actions/Docker config is merged on main. Nine actual
update PRs #5-#13 by the bot were observed open: npm packages, Actions and
Node base images. They were not merged with Phase 4 and need separate review,
especially major-version proposals. No auto-merge was configured. Generated
Vite outputs are ignored/untracked; .ts source remains.

## Existing local stack and evidence limits

- docker-compose.yml uses showtime-phase2, dedicated network and persistent
  Postgres/Redis volumes. Only gateway publishes 127.0.0.1:80. Postgres health
  gates migration; migration success/Redis health gate API, then frontends/gateway.
- Gateway routes localhost/admin.localhost to customer/admin; /api and
  /socket.io to api:4000. Frontend Nginx serves built files. Public SQL init
  and the earlier partial-initialization recovery are documented in PHASE-2.md.
- Healthy stack, migration exit 0 and Nginx validation were checked. Learner
  confirmed demo login, holds/release, Find Booking and restart persistence.
  Assistant observed guest mock booking SHOW-M8QAR6/A1 and cross-session live
  booked-seat update. No real payment/email. My Bookings was not checked in
  Phase 2 (guest checkout chosen); isolated Phase 3 tests cover ownership.
- Repeated guarded seed preserved users 2/movies 1/shows 7/bookings 1/booked
  seat rows 1. Keep the fixture. No reset/volume deletion; no claim of tested
  backup restore or current cloud inventory. Do not repeat verified tests.
- Private devops/local settings remain ignored; never read them or cloud
  credentials. Only known non-secret CI result reports may be inspected.
- Offline guide devops/visualizations/showtime-devops-map.html now includes
  actual Phase 0–4 flows, clickable CI/registry stages, URL parts, cloud
  basics, related files and manager summaries. Phase 5–13 remains roadmap. Animations explain
  recorded work; they do not execute commands or inspect live infrastructure.
  The rejected showtime-docker-flow.html stays deleted.

## Exact next DevOps action

1. Phase 4 image work is verified; do not repeat builds, scans, tags or pushes.
   Actual scan: phase4-image-scans/2026-12-09T18-22-55-787Z-e3850eea (0/0 each,
   identities/tools/manifest/source match, cleanup 0, no interruption).
   Actual pull receipt: phase4-pull-checks/2026-12-09T18-49-21-622Z-8dfe860f
   (3/3 remote manifest/config matches and digest-pinned linux/amd64 pulls,
   IDs/labels/source/hash match, no interruption). No forced fresh-byte claim.
2. Initial Billing -> Reports review was performed. Supplied crop shows no
   service rows and a zero total; filters/project are not visible. No unexpected
   cost entry is visible in that view, but this is not proof of no usage.
   Learner should confirm intended project/date privately and revisit after
   reporting catches up (typically within a day, sometimes longer). No IDs,
   emails, amounts or raw configuration needed. Continue saving the phase.
3. Review the phase-level flow in PHASE-4.md and the offline map. Project is
   a resource workspace; region/zone are locations; service API enables use;
   IAM governs access; human upload uses learner login, future program identity
   is a service account; VPC is cloud networking, not created here. Keep
   runtime/automation permissions narrow and keyless setup in the right phase.
   Do not require a quiz before saving; understanding is not established by done.
4. Phase 4 PR #14 merged; final PR run 48385169085 passed all six checks on
   15982bd. Earlier run 48383227000 on 857de8f also passed; its downloaded
   behaviour receipt matched seven inputs with tests/cleanup 0 and demo false,
   and its three CI scans were re-evaluated at 0 HIGH/CRITICAL with IDs matched.
   CI rebuilds remain distinct from the frozen publication-image receipts.
5. Current branch devops/phase-5-vm is verified; don't recreate it. Learner
   chose minimum-cost US option. VPC screenshot verified; two firewall rules,
   dedicated Reader identity, human login roles, form settings and VM Create
   learner-confirmed. Free Trial/first VM/30 GB Standard/USD 6.11 quote and
   INR 200 alert revision confirmed, not actual billing proof. Ubuntu shell login
   screenshot verified. Next: OS/hardware/privilege and scheduling readback; no duplicate VM creation. Use private
   project selection and explicit us-central1-a without sharing identifiers.
   Don't use the superseded 4 GB/Mumbai/Balanced/static-IP proposal.
   Read-only local idle snapshot was ~158 MiB for six Phase 2 containers;
   excludes host OS and peaks/amd64 differences, so no 1 GB capacity pass.
   Plan demo-hour runtime and tested stop/start/hostname/TLS before public demo.
6. Before creating a VM, teach current setup -> planned VM -> reason ->
   expected result with one customer booking example. Cover disk/RAM and
   Standard/Balanced/SSD storage, size/performance, retained-resource charges,
   network/access, isolated demo data and budget/cleanup. Recheck actual
   design/pricing and repository availability privately without identifiers.
   Use learner console/commands and simple success/redacted errors. Keep
   Vercel/Render and local fixture running until verified cutover.

Privacy: destination aliases/RepoTags and raw Docker output can contain the
withheld project ID. Do not inspect them, cloud credentials/config, private
variables or shell history to recover it. Verification helper receives the
private base only when learner executes it and suppresses raw output. Read
only known non-identifying receipts/projections. Use existing scan/pull hashes,
not direct comparison of registry manifest digest with image configuration ID.

## Teaching, privacy and resource continuity

- Teach current setup, change, reason and result in everyday Bengali-English.
  Prefer Docker Desktop/GitHub UI where clearer; group actions and defer flag
  details. Preserve deferred lessons and the phase-end manager summary.
- Batch Markdown at milestones/pauses; HTML at phase completion or explicit
  request, PDF at phase completion/wrap-up.
- Preserve Phase 1 containers/network/volume and the new Phase 2 fixture.
  Vercel/Render stay live until verified Phase 13 cutover. No cleanup here.
- GCP organization/project/billing and corrected CLI defaults asia-south1 /
  asia-south1-a are learner-confirmed historical setup, not a live inventory.
  Do not request identifiers/emails/raw configuration or inspect cloud secrets.
- Monthly INR 10,000 alerts-only budget and 25/50/75/100% thresholds are
  learner-confirmed. Credit exclusion was instructed, not independently
  checked. Alerts are not a cap. Historical calculator gross USD 122.78 and
  conditional GKE-credit base USD 44.96 are estimates, not spending permission.
  Recheck actual design/prices/eligibility before provisioning. Trial screenshot
  showed expiry 5 March 2027; no current balance claim. Disk-type lesson is due
  in Phase 5 before a real VM. No cloud VM/SQL/cluster creation is claimed here.
