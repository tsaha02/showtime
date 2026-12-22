# Phase 4: private image storage in Google Cloud

Checkpoint: 10 December 2026. Branch devops/phase-4-gcp, based on merged
Phase 3 main 45c11fc. Learner committed/pushed phase files as 857de8f, then
checkpoint 15982bd. [PR #14](https://github.com/tsaha02/showtime/pull/14) merged
as fef20bf; local main/origin/main/GitHub main sync was verified. Three images are stored
and registry/pull identities verified. Initial billing view was empty;
reporting follow-up remains. Final PR head 15982bd passed all six checks in
run 48385169085; earlier CI run 48383227000 also passed. No cloud app runtime
deployed. Learning recap remains separate from implementation completion.

## Overall flow

Local runtime build -> scan the exact images -> tag with code revision
-> private Artifact Registry -> pull/identity verification
-> later phases run these images on cloud computers.

Artifact Registry stores app packages (images); creating a repository does
not itself run ShowTime. Our intended repository is showtime in asia-south1.
Private project/account values stay on the learner's computer, not in Git/chat.

## Setup evidence and limits

- Main merge CI 48340216609: all three required jobs independently verified green.
- Branch independently verified; learner confirmed Console repository creation,
  regional Docker/gcloud helper setup, and matching CLI/Console project/account.
- Supplied Permissions screenshot shows inherited Owner (legacy) for the
  learner and the Google Artifact Registry service agent. No public principal
  visible in that table; not a complete effective IAM audit. No extra grant.
- Learner reports the projected CLI metadata matched DOCKER,
  STANDARD_REPOSITORY, immutable tags true, cleanup dry-run true, automatic
  scanning config DISABLED. This is reported read-back, not assistant cloud
  inventory. Google-managed encryption was instructed, not independently read.
- Dry run is the cleanup execution mode; it prevents cleanup deletion.
  No retention/delete rule was requested. Configure policies only after
  identifying versions needed for deployments and rollback.
- Paid automatic Artifact Analysis scanning is off; existing Trivy gate stays.
  Review actual storage/download usage; no free-use or current credit claim.

## Cloud-target runtime builds

The learner uses an Apple ARM Mac. The planned E2 cloud runtime is x86-64,
so the publication target is linux/amd64. Docker Desktop can build it using
emulation; builds may be slower. This does not prove actual cloud execution.

From the ShowTime repository root, learner runs:

```bash
docker buildx build --platform linux/amd64 --target runtime --pull --load \
  --label org.opencontainers.image.revision=45c11fc58cb8e9fe911e64a74c24acc6f4f4af00 \
  -f apps/api/Dockerfile -t showtime-api:phase4-amd64 .
```

This uses the existing API runtime Dockerfile; --load keeps the result in
local Docker. It does not start app/DB containers, change Phase 2 volumes or
push to a registry. Existing phase1/phase2/ci-scan tags are not targets.
The temporary phase4-amd64 tag is local; final registry version will use the
source commit SHA. Current application/build inputs are unchanged from
45c11fc; uncommitted Markdown checkpoints do not enter the runtime artifact.

API build is learner-reported complete. Read-only local Docker inspection
independently verified linux/amd64 and revision
45c11fc58cb8e9fe911e64a74c24acc6f4f4af00, image ID:
sha256:7b1631b90ede77ffff558d95623810b1a32625628be89ded223baaf97684310c.
No API/DB container was started for this inspection. It proves the stored
platform/label, not a full runtime behaviour or security pass.

Next learner builds customer web, then admin, from the repository root:

```bash
docker buildx build --platform linux/amd64 --target runtime --pull --load \
  --label org.opencontainers.image.revision=45c11fc58cb8e9fe911e64a74c24acc6f4f4af00 \
  -f apps/web/Dockerfile -t showtime-web:phase4-amd64 .

docker buildx build --platform linux/amd64 --target runtime --pull --load \
  --label org.opencontainers.image.revision=45c11fc58cb8e9fe911e64a74c24acc6f4f4af00 \
  -f apps/admin/Dockerfile -t showtime-admin:phase4-amd64 .
```

Learner reports both builds complete. Read-only Docker inspection verified
all three images as linux/amd64 with revision
45c11fc58cb8e9fe911e64a74c24acc6f4f4af00. Their exact IDs are recorded in
[phase4-images.json](phase4-images.json):

| Image | Inspected ID prefix |
|---|---|
| API | 7b1631b90ede |
| Web | a71da36d0dcf |
| Admin | fc85ac6211b5 |

This is 3/3 local build/platform/label checks; security and cloud execution
are not established by those checks alone.

## Current step: scan these exact publication images

From the repository root, learner runs:

```bash
node devops/scripts/scan-phase4-images.cjs
```

This helper validates the public source revision/manifest, resolves each
local tag to the recorded platform/revision/ID, exports each image by its
immutable ID and scans the archive using the pinned Trivy scanner. Only the
scanner tool is built; app images are not rebuilt or started. Scanner mounts
contain input/archive, reports and cache only, without Docker socket, source
or private settings. Existing Phase 3 CI image builds/scans remain unchanged.

The gate reuses scan-images.cjs's HIGH/CRITICAL (including unfixed), EOL,
missing coverage and scanner-error checks, and additionally verifies that
each Trivy report describes the intended image ID/platform. Tag/manifest/tool
changes during the scan or cleanup errors also block passing. It saves dated
results under ignored devops/local/ci/phase4-image-scans/<run-id>/, including
image IDs, source revision, tool hashes and cleanup result. Upload must use
those same IDs; an earlier CI result cannot establish a new build's safety.

Expected final line: PASS: all three Phase 4 publication image scans.
If it fails, inspect the exact report/failure; no blanket ignore or rebuild
is automatic. Native frontend bundles do not retain a complete npm inventory;
known runtime package scans are not a full application security audit.

Helper guard tests (node --test devops/scripts/scan-phase4-images.test.cjs)
passed locally using synthetic reports and isolated fake Docker/Git binaries.
They cover identity/platform/source drift, missing reports, HIGH findings,
scanner/cleanup errors and restricted export/mount operations. Synthetic
reports stay in a deleted temporary fixture, never the real result folder.
CI quality runs these guard tests too. Actual publication scan completed in
2026-12-09T18-22-55-787Z-e3850eea. Independently reviewed all three real reports:
0 HIGH/0 CRITICAL each, intended IDs/platform, matching manifest/tool hashes,
source revision, no interruption and cleanup exit 0. Current local candidate
identities still match. These are dated runtime-package results with the
coverage limits above. No image publication or app deployment yet.

## Registry names (learner-reported complete)

A registry name has this shape:

```text
asia-south1-docker.pkg.dev/PROJECT_ID/showtime/IMAGE:SOURCE_COMMIT
```

Host selects the Mumbai registry; project selects the learner's private GCP
project, showtime is the repository, IMAGE is api/web/admin, and SOURCE_COMMIT
is the application code version. The source revision remains 45c11fc because
this phase changes tooling/docs, not runtime inputs. A tag gives an existing
image another reference; docker push will upload it in the next step.

Learner runs in the same Mac terminal (project/account already privately
matched). Values stay local; do not send these variables or full image URLs:

```bash
SHOWTIME_REGISTRY_BASE="asia-south1-docker.pkg.dev/$(gcloud config get project)/showtime"
SHOWTIME_IMAGE_REVISION=45c11fc58cb8e9fe911e64a74c24acc6f4f4af00

docker tag sha256:7b1631b90ede77ffff558d95623810b1a32625628be89ded223baaf97684310c "$SHOWTIME_REGISTRY_BASE/api:$SHOWTIME_IMAGE_REVISION"
docker tag sha256:a71da36d0dcfbf73de130ca55740f23343c10a4ca3cd659a9ec53672598449c0 "$SHOWTIME_REGISTRY_BASE/web:$SHOWTIME_IMAGE_REVISION"
docker tag sha256:fc85ac6211b5671e2470b2ee65c98bee879ebdc7403f99f82ebacce755a9ec97 "$SHOWTIME_REGISTRY_BASE/admin:$SHOWTIME_IMAGE_REVISION"
```

Learner reported naming done on 10 December. Registry aliases have not been
independently inspected because they contain the withheld project ID. No
push result is claimed yet. Successful docker tag normally returns without output. The first two assignments keep
the address and source version in this shell; a reopened terminal needs them
set again. Tagging uses the scanned immutable source IDs, not rebuilt images.
The shell block was syntax-checked with zsh -n only, not executed by assistant.

Privacy: destination references contain the withheld project ID. After tagging,
do not inspect/log all RepoTags or raw Docker/cloud configuration. Any later
identity check should project only image ID/platform/revision, using the
learner's private target reference locally. Do not add full URLs to Git.

## Manual upload (learner-reported complete)

Push uploads an image from Docker on the Mac to its private registry address.
In the same terminal where the naming block ran, learner executes:

```bash
docker push "$SHOWTIME_REGISTRY_BASE/api:$SHOWTIME_IMAGE_REVISION" &&
docker push "$SHOWTIME_REGISTRY_BASE/web:$SHOWTIME_IMAGE_REVISION" &&
docker push "$SHOWTIME_REGISTRY_BASE/admin:$SHOWTIME_IMAGE_REVISION"
```

The chain stops if a push fails. Expected output includes uploaded/already
existing layers and a final sha256 digest for each image. Refresh the
showtime repository in Console to see api/web/admin with the source commit
tag. This stores packages; later phases run them as applications.

Learner reports all three pushes complete on 10 December; actual stored
identity verification is the next step. No push was run by assistant.
If a terminal was reopened, set the two variables again using the first two
assignments above, privately confirming the intended project. A digest from
push identifies a registry manifest; it need not equal Docker's local image
configuration ID. Verification must pull/check the intended platform/config
identity rather than directly equating these different digest types.

After learner reports completion, verify stored/pulled identities with a
privacy-preserving projection/receipt: source revision, platform, image IDs
and registry digests only, no full URLs/accounts/config. Pull may reuse local
layers; report that accurately. No deletion of app images, containers or
volumes is required. Push output may contain the private project ID; request
simple success or redacted errors rather than full logs.

## Current step: verify registry contents and pulled identities

Learner runs in the same Mac terminal with the private base variable set:

```bash
node devops/scripts/verify-phase4-images.cjs "$SHOWTIME_REGISTRY_BASE"
```

The helper receives that address locally as an argument; it does not read
cloud account configuration or print/store the private base. It validates
the latest actual scan receipt and its tool/manifest/report identities first.
Then it resolves the source-commit tag remotely with Docker imagetools,
selects the single linux/amd64 manifest if an index is returned, and checks
that the registry's configuration digest is the scanned image ID.

It pulls that exact platform manifest by digest and inspects only the local
ID/platform/revision label, then rechecks the remote tag for changes. A
registry manifest digest differs from its configuration/image ID; both are
recorded separately. Pull can reuse local layers. This proves registry
availability and digest-pinned pull/identity checks, not a forced transfer of
every image byte or application execution.

Expected final line: PASS: all three Phase 4 registry/pull identity checks.
The non-identifying receipt is saved under ignored
devops/local/ci/phase4-pull-checks/<run-id>/summary.json. It contains only
source revision, image IDs, registry/platform digests, tool hash, scan-run
reference and status; no project ID, account or full destination URL. Raw
Docker output is captured/suppressed to protect those values. Failure messages
are fixed/redacted; inspect failed operations privately if further detail is
needed. Invalid/missing shell value or a failed/mismatched latest scan blocks
verification. No fallback to an older green scan.

Preparation validation: eight combined scanner/verifier tests passed locally.
Verifier tests cover single/index manifests, wrong config/platform/revision,
missing AMD64, moving tags, invalid JSON, pull/auth failures, failed-scan
blocking and private-marker suppression. Synthetic receipts and fake tools
stay only in removed temporary fixtures, never the actual result folder.
CI quality runs both test files. Actual verification completed: run 2026-12-09T18-49-21-622Z-8dfe860f,
3/3 remote and pulled image identities match, no interruption. Reviewed receipt
source/manifest/verifier hash against current files. Public non-identifying
historical evidence is in phase4-verification.json; it is not proof resources
will continue to exist. Actual registry manifest digests:

| Image | Registry/platform manifest digest prefix | Matched config ID prefix |
|---|---|---|
| API | 2c0884cf8374 | 7b1631b90ede |
| Web | 14314428c141 | a71da36d0dcf |
| Admin | 3554e50e93f8 | fc85ac6211b5 |

No app containers/data were touched. Do not repeat successful publication
checks merely to manufacture progress.

## Phase-level recap reference

| Term | Plain meaning | Actual ShowTime connection |
|---|---|---|
| Project | Workspace holding cloud resources | Learner privately chose the intended repository project |
| Region / zone | Geographic region; separate locations inside it | Registry is Mumbai asia-south1; no VM zone selected in this phase |
| Service API | Enables use of a Google service | Artifact Registry API enabled by learner |
| IAM / role | Who may do which action | Existing inherited Owner used manually; Reader downloads, Writer uploads/downloads |
| Service account | Identity for a program/computer | Future runtime needs scoped Reader; no new key/service account created for this manual upload |
| VPC | Cloud network connecting computers/services | No VPC provisioned here; Mac used authenticated Google registry access |
| Source tag | Version name tied to application code | Full 45c11fc source SHA, while phase tools/docs are newer |
| Digest | Content fingerprint | Registry manifest digest and image config ID are different objects; verifier connects them |

A future customer booking A1 will reach a cloud computer running the stored
API/web image. This phase stored and verified the packages; the existing
local app/Vercel/Render still handles its own runtime. Manual upload was done
with the learner's identity. A later cloud computer's program identity should
receive only needed repository read access, not a copy of broad human Owner.
Keyless automated deployment is a later phase, not claimed complete here.
The map includes these references; explanation delivered/prepared does not
establish mastery. Phase 0/1 deferred learning stays open.

## Cost, retention and recovery wrap-up

- Official pricing covers stored artifacts and outbound transfer; upload data
  into Google Cloud is free. Pull to the Mac can incur Internet egress; local
  layer reuse means actual transferred bytes may be smaller, not proven zero.
  Free storage allowances apply across a billing account, not per project.
- Automatic paid Artifact Analysis is disabled for this repository; the
  Trivy gate remains. No current credit balance/bill amount is claimed.
- Keep the repository and these versions for the next runtime phase. Cleanup
  is Dry run and no delete rule was applied. Review retention before enabling
  deletion; preserve deployed and rollback versions. Immutable tags protect
  version references but aren't a database backup or disaster-recovery test.
- Registry failure/credentials/network issues should block verification or
  image retrieval; do not weaken image checks or delete local fixture data.
  Known digests/source IDs provide stable references; future runtime rollback
  must be verified in its phase. No VM/SQL/GKE app deployment/restore claimed.
- Learner checked Billing Reports on 10 December and supplied an empty service
  table with a zero displayed total. No unexpected cost entry is visible in
  that view; project/date filters are outside the crop and not independently
  verified. Confirm them privately and revisit after reporting catches up.
  An empty report is not proof no usage occurred or no later charge will appear.

## Remaining acceptance and next action

Technical checks are verified: 3/3 target builds/labels, exact scans and
registry/pull identities. Initial billing review performed; remaining: reporting
follow-up, learner's phase
recap/guide review. Phase PR/final-head checks/merge and local main sync are
verified; next implementation phase is Phase 5. Preserve required topics and
checks; don't infer full understanding or phase closure from acknowledgements.
The assistant prepares files and reviews evidence; learner runs Git/console
steps unless explicitly delegated. Keep Vercel/Render and local fixtures.

References: [Docker platforms](https://docs.docker.com/build/building/multi-platform/),
[push/pull](https://docs.cloud.google.com/artifact-registry/docs/docker/pushing-and-pulling),
[access roles](https://docs.cloud.google.com/artifact-registry/docs/access-control),
[service accounts](https://docs.cloud.google.com/iam/docs/service-account-overview),
[VPC](https://docs.cloud.google.com/vpc/docs/vpc),
[pricing](https://cloud.google.com/artifact-registry/pricing).
