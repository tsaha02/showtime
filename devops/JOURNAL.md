# DevOps Journal

Write one entry per working session, newest at the bottom. Be specific:
copy the exact commands and the exact error messages. These details are
what you'll be asked about in reviews and interviews.

**Never paste secrets here** (passwords, keys, tokens, connection
strings with passwords). Write `<redacted>` instead.

---

## Entry template (copy this for each session)

```
## YYYY-MM-DD: Phase N: <short title>

**Goal for today:**

**What I did:**
1.
2.

**Commands I ran (and what each one does):**
    <command>        # explanation

**What broke and how I fixed it:**
- Error:
- Cause:
- Fix:

**What I learned (in my own words):**

**Resources created in GCP (so I remember to clean up):**

**Cost so far (from the Billing page):** $

**Validation evidence (tests, logs, redacted screenshots, PR link):**

**Environment and data isolation checked:**

**Recovery/rollback tested and limitations:**

**Cleanup performed / resources still running:**

**Current day/phase, time spent and exact resume action:**

**Next step:**
```

---

## Progress tracker

| Phase | Topic | Status | Date done | PR |
|---|---|---|---|---|
| 0 | Tools, Linux/networking, cost controls, Git workflow | Setup/Git done; learning deferred | | [#1](https://github.com/tsaha02/showtime/pull/1) (merged) |
| 1 | Docker | Implementation merged; learning deferred | | [#2](https://github.com/tsaha02/showtime/pull/2) (merged) |
| 2 | Docker Compose | Local runtime checked; PR review pending | 2026-12-09 (runtime) | [#3](https://github.com/tsaha02/showtime/pull/3) (open) |
| 3 | CI + race/auth/booking tests | Not started | | |
| 4 | GCP foundations + Artifact Registry | Not started | | |
| 5 | VM + Nginx + HTTPS | Not started | | |
| 6 | Isolated data, Cloud SQL, secrets, restore + migration safety | Not started | | |
| 7 | Kubernetes locally | Not started | | |
| 8 | GKE routing/TLS, two-pod tests + recovery | Not started | | |
| 9 | CD with GitHub Actions | Not started | | |
| 10 | Terraform | Not started | | |
| 11 | Monitoring and alerts | Not started | | |
| 12 | Security hardening | Not started | | |
| 13 | Cutover and cleanup | Not started | | |

---

## Entries


## 2026-12-04: Documentation review (before Phase 0)

**Goal for today:** refine the learning plan before implementation.

**What changed:** added Linux/networking foundations, behavioural CI tests,
correct Socket.IO affinity requirements, staging/production data isolation,
health/shutdown checks, Redis/Spot failure exercises, safe migrations and
cutover, earlier observability, and explicit cost/recovery limitations.
Updated the companion PDF and current-deployment/interview documentation.

**What has not been completed:** no phase implementation or cloud setup
was performed. All phase statuses remain Not started.

**Resources created in GCP:** none during this documentation session.

**Cost so far:** not checked; no new cloud resources requested.

**Next step:** Phase 0, with the learner running commands and recording
actual results. Add the documentation commit/PR link when available.


## 2026-12-04: Six-hour schedule and chat-independent handoff

**Decision:** work six hours daily, targeting 14 working days (84 hours).
Use two three-hour blocks; include study, debugging, verification and
documentation. Extra days are allowed; no exercises or checks are skipped.
No start date has been chosen. Review the estimate after Days 3 and 7.

**Documentation prepared:** day-by-day allocation in `README.md`,
`CONTINUE.md` with a restart prompt and exact next action, and root
`AGENTS.md` with DevOps teaching and session-handoff instructions.
The earlier plan update is commit `1697a7f`.

**Verified progress:** planning/documentation only. All implementation
phases remain Not started; no tool inventory or cloud verification has
been performed. No GCP resources were created during this session.
Costs and existing resources remain unverified.

**Next action:** start Phase 0 with a read-only tool inventory run by the
learner, then use those results to choose setup steps. See `CONTINUE.md`.


## 2026-12-04: Phase 0 — first tool inventory

**Evidence:** learner supplied terminal output from the requested inventory.

| Command run by learner | Observed result |
|---|---|
| `git --version` | 2.54.0 |
| `node --version` | v24.15.0 |
| `npm --version` | 11.12.1 |
| `docker --version` | 29.4.1, build 055a478 |
| `docker info --format '{{.ServerVersion}}'` | Failed: Docker API socket missing |
| `kubectl version --client` | v1.34.1; Kustomize v5.7.1 |
| `gcloud version` | `zsh: command not found: gcloud` |
| `helm version --short` | `zsh: command not found: helm` |
| `terraform version` | v1.16.3, darwin_arm64; printed update notice naming 1.17.3 |
| `gh --version` | `zsh: command not found: gh` |

**Error:** Docker reported `connect: no such file or directory` for
`~/.docker/run/docker.sock`. The CLI is installed, but the configured
engine endpoint was unavailable. Likely next check: start Docker Desktop;
if it still fails, inspect engine status/context rather than reinstalling.
The assistant verified that `/Applications/Docker.app` exists.

**Status:** Phase 0 In progress; no installation, engine startup, Terraform
upgrade, GCP setup or cloud resource creation has been verified. Costs
and existing cloud resources remain unverified. No implementation PR yet.

**Next step (proposed, not yet executed):** learner runs `brew --version`,
opens Docker Desktop with `open -a Docker`, then repeats the formatted
Docker server-version check after the engine is running. Use the results
to choose missing-tool setup. See `CONTINUE.md` for the current handoff.


## 2026-12-04: Phase 0 — Homebrew and Docker engine verified

**Evidence:** learner ran `brew --version` and reported Homebrew 7.0.13.
The repeated `docker info --format '{{.ServerVersion}}'` returned 29.4.1.
The Docker engine endpoint is now responding. The exact startup action
was not reported, so it is not recorded as an executed command.

**Lesson:** Docker CLI installation and engine availability are separate
checks. Initial socket failure is resolved; container execution has not
yet been tested. No reinstall was needed to obtain a server response.

**Next commands (proposed, not executed):** `brew update`,
`brew install --cask gcloud-cli`, and `brew install helm gh`, followed by
version checks for all three tools. Official installation sources checked:
[Google Cloud](https://docs.cloud.google.com/sdk/docs/downloads-homebrew),
[Helm](https://helm.sh/docs/intro/install/), and
[GitHub CLI](https://github.com/cli/cli/blob/trunk/docs/install_macos.md).

**Status:** Phase 0 remains In progress. No cloud resources created during
this step; cloud account/project, costs, and existing resources remain
unverified. Missing-tool installation and authentication are not complete.


## 2026-12-04: Phase 0 — missing tools available

**Evidence:** learner supplied output from `gcloud version`,
`helm version --short`, and `gh --version`.

| Tool | Observed version |
|---|---|
| Google Cloud SDK | 594.0.1; core 2026.11.21 |
| SDK components | bq 2.1.42; bundled-python3-unix 3.14.9; gcloud-crc32c 1.0.0; gsutil 5.38 |
| Helm | v4.3.2+g8346aaa |
| GitHub CLI | 2.106.1 (2026-12-03) |

**Outcome:** the three previously missing tools now resolve from the
terminal. Exact installation commands were not reported, so they are not
recorded as executed. No authentication or cloud configuration verified.

**Next steps (proposed, not run):** `docker run --rm hello-world` to prove
container execution; `gh auth status --hostname github.com` to check the
active GitHub login before branch/PR work. Do not share token values.
Phase 0 remains In progress. No cloud resources created in this step.


## 2026-12-04: Phase 0 — container smoke test passed; GitHub login pending

**Commands run by learner:** `docker run --rm hello-world` and
`gh auth status --hostname github.com`.

**Observed Docker result:** image was missing locally, downloaded from
Docker Hub for arm64v8, then printed Hello from Docker. Reported digest:
`sha256:1e4c05b897a751332ce85c7e9449da2d93514ea2dea6dbb0e2753c9e949b2bfa`.
This verifies image download and container execution; `--rm` requests
container cleanup on exit while retaining the local image.

**Observed GitHub result:** not logged into any GitHub hosts. Installing
the CLI did not authenticate it; no login has yet been verified.

**Next action (proposed, not run):** learner uses
`gh auth login --hostname github.com --git-protocol https --web`, completes
browser authorization privately, then repeats `gh auth status --hostname
github.com`. Never record device codes, tokens or passwords.

**Status:** Phase 0 In progress; GitHub workflow, Linux/networking, GCP
setup, cost controls and remaining phase checks are still unfinished.
No cloud resources created during this step.


## 2026-12-04: Phase 0 — GitHub authentication verified

**Evidence:** learner ran `gh auth status --hostname github.com`.
It reported active account `tsaha02`, credential storage in keyring,
and HTTPS for Git operations. Token values are not recorded. The exact
login command was not supplied, so only the status check is recorded.

**Repository check by assistant:** current branch
`devops/update-learning-plan` at `9bb3fb7`; local `main` and its cached
`origin/main` reference at `8fc15e1`. Remote state has not been refreshed.
Four DevOps documentation files contain uncommitted progress notes;
no Phase 0 branch/PR has been created yet.

**Next action (proposed, not run):** learner creates
`devops/phase-0-setup` from the current branch, inspects status/diff, and
checks `gh repo view --json nameWithOwner,defaultBranchRef`. Preserve the
progress notes; verify the repository before a push or draft PR.

**Status:** Phase 0 In progress. Tools, Docker smoke test and GitHub login
are verified. Git workflow, Linux/networking, GCP setup, cost controls,
and remaining phase checks are unfinished. No cloud resources created.


## 2026-12-04: Phase 0 — branch and repository verified

**Commands run by learner:** `git switch -c devops/phase-0-setup`,
`git status --short`, `git diff --stat`, and
`gh repo view --json nameWithOwner,defaultBranchRef`.

**Results:** new branch created successfully; four DevOps progress files
remain modified. GitHub reports `tsaha02/showtime`, default branch `main`.
Assistant reviewed the text diff and confirmed `git diff --check` passes.
The regenerated PDF has been visually reviewed after progress updates.

**Lesson:** creating the branch preserves uncommitted working-tree edits.
A branch made from the documentation branch inherits its two existing
commits (`1697a7f`, `9bb3fb7`); the eventual PR to main will include them.
Staging selects files, committing saves a local snapshot, pushing uploads
commits, and a draft PR starts review while work is still in progress.

**Next action (not yet executed):** stage the four explicit progress files,
review staged changes, commit, push the Phase 0 branch, and open a draft PR.
Keep the PR draft until remaining Phase 0 checks pass. Record actual commit
and PR URL when verified. No cloud resources created in this step.


## 2026-12-04: Phase 0 — first progress commit and draft PR verified

**Evidence:** learner supplied https://github.com/tsaha02/showtime/pull/1.
Assistant inspected local Git state and used read-only GitHub CLI to
verify PR state.

- Commit: `1b53614` — `docs: record Phase 0 setup progress`.
- Branch/upstream: `devops/phase-0-setup` / `origin/devops/phase-0-setup`.
- Working tree was clean immediately after the learner's commit/push.
- PR #1: OPEN and draft; head `devops/phase-0-setup`, base `main`.
- PR title: DevOps Phase 0: learning plan and setup progress.

**Outcome:** local snapshot, branch upload, and draft review workflow are
verified. The PR remains draft while Phase 0 continues. This journal and
handoff update are new local edits, not part of the already-pushed commit.

**Next action:** learner checks Google Cloud Console account/trial/billing
state and whether a project exists. Use the result before choosing trial
enrollment or project creation. Linux/networking, budget alerts, gcloud
authentication/configuration, cost estimate and cleanup plan remain.
No cloud resources were created during this step.


## 2026-12-04: Phase 0 — Google Cloud credits reported

**Learner report:** account setup is complete and about 27,000 credits are
displayed. INR is inferred from context, not explicitly confirmed; exact
amount/currency, expiry date and Free trial versus Paid account status
are not verified. Account signup does not need repeating.

**Next action (proposed, not completed):** create or select a dedicated
`showtime-devops` project and report its project ID; confirm trial/credit
details. Then set project billing and budget alerts before provisioning
infrastructure. When configuring budgets, exclude promotional credits
from cost calculations to avoid credits masking trial usage.

**Status:** Phase 0 remains In progress. Project creation, billing linkage,
budget alerts, gcloud authentication/configuration, cloud resource costs,
Linux/networking foundations, and cleanup planning are still unverified.
The assistant has not created any cloud resources.


## 2026-12-04: Phase 0 — project billing and budget setup confirmed

**Learner confirmations:** project exists under the intended organization;
billing account is linked. Project ID and billing identifiers are kept
private at the learner's request. Use placeholders and private local
selection in future instructions; never request raw configuration output.

**Screenshot evidence:** free-of-charge trial expires 5 March 2027. Budget
wizard shows monthly scope, one selected project, all services, INR
10,000 target, actual-spend alerts, and billing admins/users email enabled.
The learner confirmed Done after instructions to set thresholds to
25/50/75/100 percent and finish the wizard. Budget name supplied in the
wizard: `showtime-learning-budget`. This is learner-confirmed creation,
not an independent API inspection or a test of delivered alert emails.

**Important configuration:** learner was instructed to select only the
ShowTime project and exclude promotional credits so trial credits do not
mask usage. The expanded credit selections were not supplied; do not claim
independent verification. Alerts-only budgets notify, rather than cap spend.

**Plan adjustment:** the chosen local-currency budget replaces the earlier
USD threshold examples: monthly INR 10,000, with alerts at INR 2,500,
5,000, 7,500 and 10,000 of tracked usage. It is a monitoring threshold, not
a resource-cost estimate or spending authorization.

**Next action (not run):** `gcloud init`, privately select the existing
account/project, set region/zone defaults, and inspect configuration
locally. Report only completion or a redacted error. Phase 0 remains
In progress; Linux/networking, cost estimate, cleanup plan, configuration
and phase acceptance checks remain. No infrastructure deployed by assistant.


## 2026-12-04: Phase 0 — gcloud configuration values verified

**Evidence:** learner supplied `gcloud config list` output. Active
configuration is `default`; intended account/project are set (identifiers
redacted here), compute region is `asia-south1`, zone is `asia-south1-a`,
and usage reporting is disabled. Exact preceding setup commands were
not supplied. No live project API permission test has been performed.

**Lesson:** configuration values provide command defaults; setting a
region/zone does not create infrastructure or locate the project itself
in a region. Preserve the working default configuration for now.

**Next action (proposed, not executed):** local fundamentals exercises
covering working directory, permissions, shell process, free disk, DNS
lookup and HTTPS headers. Learner reports only non-sensitive observations
and explains the request path. Then complete the initial cloud estimate
and cleanup checklist, commit/push notes and finish Phase 0 acceptance.
The assistant has created no infrastructure.


## 2026-12-04: Phase 0 — project correction and local fundamentals

**Correction to earlier configuration entry:** learner noticed the initial
CLI project selection was wrong. Assistant proposed setting the intended
project locally and checking it with `gcloud config get-value project`;
learner confirmed Done. Correct selection is learner-confirmed, not an
independent API test. Keep project/account identifiers redacted.

**Observed/reported local exercise results:**
- Shell command is `/bin/zsh`, with PID and parent PID present.
- `curl -I https://example.com` returned HTTP/2 200 and HTML headers;
  Cloudflare cache header was HIT.
- Learner explained that dig checks IPs and curl returns response headers;
  assistant clarified dig queries DNS records and curl's `-I` selects headers.
- Learner confirmed that `ls -ld .` begins with d and `df -h .` shows
  available disk space. No private paths/disk details were requested.
- Full dig and pwd outputs were not shared; do not invent values.

**Learning covered:** directory type, shell process/parent, disk inspection,
DNS versus HTTP, status 200, and the DNS → connection → TLS → HTTP sequence.
Permissions interpretation, ports and localhost/container networking still
need explanation/practice; no permissions were changed.

**Next:** short permissions/networking concept check, initial regional
cost estimate with explicit assumptions, cleanup checklist, then commit
and push notes to the existing draft PR. Do not mark Phase 0 complete yet.


## 2026-12-08: Phase 0 — initial cost estimate consolidated

**Learner evidence:** calculator experiments and supplied GKE/networking
screenshots. No compute, database, cluster, load balancer or repository
was deployed through this exercise.

| Calculator item | Monthly USD reported/observed |
|---|---:|
| Temporary practice VM | 4.82 |
| GKE gross | 83.61 |
| PostgreSQL including 10 GB backup allowance | 12.20 |
| Regional Mumbai load-balancer base | 21.90 |
| Artifact Registry, 3 GiB allowance | 0.25 |
| Combined calculator total | 122.78 |

**Learning and corrections:**
- Lower runtime reduced the VM estimate from about 16 to about 5; disk
  comparisons were whole-VM totals: Standard 4.10, Balanced 4.82, SSD 5.66
  for the reported 10 GB selection. Disk types will be taught explicitly
  in Phase 5, before real provisioning.
- SQL db-f1-micro, one instance, Mumbai, 10 GB SSD, no HA/commitment:
  180-hour estimate 2.77 versus 730-hour estimate 11.24; adding assumed
  10 GB backups gave 12.20. These are estimates, not measured production fit.
- GKE screenshot confirms 73.00 management + 8.81 nodes + 1.80 disks.
  Monthly eligible management credit is separate from trial credit and
  is applied by billing; actual account allowance not independently checked.
- The networking product is under Networking → Cloud Load Balancing.
  Literal per-second traffic labels conflict with monthly-input guidance.
  A mistaken zero forwarding-rule count explained the 0.01/0.00 quotes.
  Latest screenshot shows one rule, zero traffic inputs and base 21.90.
  Traffic is not included in that base amount.

**Initial GKE learning budget:** base USD 44.96 after conditional 73.00
management credit and excluding the temporary VM. Add explicit planning
allowances of 5.00 for traffic, 5.00 for supporting services and 5.00
contingency: USD 59.96, rounded about 60/month before tax/currency effects.
These reserves are not Google quotes or guaranteed upper bounds. Without
management credit, base is 117.96 before allowances. Paid NAT/extra services
require a separate revision if needed. See the master plan for assumptions,
sources, runtime/storage caveats, and production limitations.

**Next action:** learner reviews this initial budget summary. Then prepare
and explain cleanup checklist, short learning recap and final Phase 0
commit/PR review. Phase 0 remains In progress; no cloud state was inspected.


## 2026-12-08: Phase 0 — cleanup plan prepared

**Learner confirmation:** no real cloud VMs, databases or clusters were
created; only the calculator was used for those resources. This is not an
independent inventory of the account. Project, billing linkage, organization
and budget alerts were set up earlier and remain in place.

**Prepared:** cleanup checklist in the master plan covering future VM and
GKE pauses/removal, load balancers, IPs, disks/Redis volumes/snapshots,
SQL/backups, old images, secrets/logs and extra services, protected Terraform
state, and billing review. No deletion commands were executed or requested.

**Teaching point:** a cloud service keeps running independently of the
laptop. Stopping compute and removing all retained resource charges are
different actions. Data needed for recovery must survive cleanup. Keep
Vercel/Render until the final verified cutover.

**Remaining:** short learner recap of browser request flow, then review
and commit/push the current documentation, finish PR #1 review and merge
through the learner's Git workflow once Phase 0 acceptance is satisfied.
Phase 0 remains In progress until the recap and review are complete.


## 2026-12-08: Phase 0 - foundation review and two-step finishing request

**Learner feedback:** a short recap was insufficient because foundational
terms and the reasons for calculator choices remained unclear. The learner
requested Bengali-English teaching. After an explanation distinguishing
containers, Compose service names, environment variables and connections,
the learner reported that distinction clear; this is self-reported
understanding, not a demonstrated deployment or networking exercise.

**Requested workflow:** provide the remaining Phase 0 explanations and local
practice in one response now; perform the Git workflow in the next prompt.
This changes presentation pace, not the required topics or completion checks.

**Prepared:** foundation-review section in the master plan and a consolidated
teaching response covering browser request flow, TCP/TLS/HTTP, localhost and
VPC, operating-system/files/permissions, processes/signals, environment
variables, service logs, disk/RAM, cloud-service purpose and cost/cleanup
assumptions. Root instructions now preserve the Bengali-English preference.

**Local exercises supplied, not executed by the assistant:** macOS listening
ports with lsof; command-scoped nonsecret environment variable with Node;
own disposable sleep process inspection and SIGTERM; macOS memory summary;
named local hello-world container logs and removal of that exited container.
Earlier verified setup, disk/shell/curl observations need not be repeated.
No outcomes for these new exercises or learner request-flow recap are yet
reported. Linux ss and real deployment details remain for the Linux VM phase.

**State:** Phase 0 In progress. No cloud resources, Git commit, push or PR
mutation performed. Initial estimate and cleanup plan remain recorded;
calculator resources were not provisioned. Existing local documentation
changes remain uncommitted; regenerate and visually review the companion PDF.

**Exact next action:** learner works through the supplied review/practice.
At the next Git prompt, collect concise success/failure results and a short
own-words request-flow recap without private outputs, resolve failures,
then guide review, commit/push and completion of existing draft PR #1.
Do not mark the phase complete solely because the explanation was supplied.


## 2026-12-08: Phase 0 - Git checkpoint prepared for learner execution

**Learner request:** go ahead with the Git step following the consolidated
foundation lesson. This is not a report that the new local exercises ran.
Requested concise exercise outcomes and an own-words browser request recap;
neither has been supplied at this checkpoint.

**Read-only verification:** current branch devops/phase-0-setup; local HEAD
1b53614 (docs: record Phase 0 setup progress); six changed files:
AGENTS.md, devops/CONTINUE.md, devops/JOURNAL.md, devops/README.md,
devops/ShowTime-DevOps-Learning-Plan.pdf and devops/scripts/build-guide.cjs.
Inspected text changes; git diff --check passed before this entry.

**GitHub verification:** PR #1 remains OPEN/draft, with head
devops/phase-0-setup and base main. Existing Vercel Preview Comments,
showtime-admin and showtime-web-frontend checks report success for the
previously pushed revision. No result is claimed for uncommitted changes.

**Prepared workflow:** explicitly stage those six files; inspect staged
diff/check/stat; commit as docs: update Phase 0 learning notes; push the
existing branch; verify working tree and PR. Commands are for the learner
to execute. No git add, commit, push, PR-ready or merge was executed by
the assistant. Rebuild the PDF from these notes before staging.

**Status and next action:** saving this progress checkpoint can proceed
without claiming phase completion. Learner runs the review/commit/push
commands and reports outcomes. Keep Phase 0 In progress and PR draft until
remaining learning evidence and final review are satisfied. No cloud
resources were created, inspected or deleted in this Git preparation step.


## 2026-12-08: Phase 0 - learner defers exercises and explanations

**Explicit learner instruction:** skip the exercises and explanations for
now. Respect this change rather than requiring results or a request-flow
recap before proceeding with Git. Earlier requests for that evidence are
superseded for the current step.

**Record:** local practice and recap are deferred, not executed or passed.
Phase 0 remains In progress with deferred learning recorded. No new cloud
or Git mutation was performed. Branch remains devops/phase-0-setup at
1b53614 with the same six documentation-related files modified.

**Next action:** learner stages/reviews, commits and pushes the prepared
documentation checkpoint using the supplied Git commands. Verify actual
results and continue PR review without restarting the deferred lesson.


## 2026-12-08: Phase 0 - setup/Git checkpoint merged and main verified

**Learner evidence:** terminal output confirms commit 8f61aef, docs: update
Phase 0 learning notes, containing the six staged documentation-related
files. Push advanced origin/devops/phase-0-setup from 1b53614 to 8f61aef;
subsequent status showed a clean, synchronized branch. Learner later
reported Done after the PR/main commands were supplied.

**Independent read-only verification:** GitHub PR #1 head was exactly
8f61aef72974e71e41a513580f9acac93b636eac. Vercel Preview Comments,
showtime-admin and showtime-web-frontend all passed; GitHub reported the
head mergeable before merge. PR is now MERGED, with merge commit
103920070a1eb9b4ad1b4507321a1f19cf1f8185. GitHub mergedAt is
2026-12-07T19:33:49Z, corresponding to 8 December in Asia/Kolkata.
Local main and its upstream reference match 1039200; working tree was
clean before this documentation update. Exact learner merge commands
were not reported; no particular merge method is claimed.

**Outcome:** Phase 0 setup and Git workflow are complete. Foundation
practice and learner recap remain explicitly deferred; they were not
executed or passed merely because the PR merged. Tracker and handoff now
distinguish completed setup from deferred learning. Phases 1-13 remain
Not started. Existing Vercel/Render services are retained; no new cloud
inventory, deployment or cleanup was performed.

**Prepared after merge:** this journal, continuation checkpoint, plan status
and regenerated PDF are new local uncommitted edits, not part of 8f61aef
or the merge commit. Carry them into the next phase branch rather than
repeating the Phase 0 commit loop solely for this verification note.

**Exact next action:** when the learner starts Phase 1, guide
git switch -c devops/phase-1-docker from current main, then inspect app
scripts/dependencies/config and prepare the Docker implementation in
that phase. Learner runs the branch and learning/deployment commands.
Do not repeat PR #1 work or resume deferred exercises without a request.


## 2026-12-08: Phase 1 - branch verified and Docker build context prepared

**Learner request:** start Phase 1 and state how many phases remain.
Thirteen implementation phases remain, including current Phase 1; the
deferred Phase 0 learning items are tracked separately.

**Observed:** current branch is devops/phase-1-docker, already created
before inspection. Do not request branch creation again. The four local
post-merge handoff/plan/journal/PDF edits are carried into this branch.
Inspected workspace package scripts, Turbo config, TypeScript/Vite config
and gitignore. API builds with tsc and starts dist/index.js; frontends
build with tsc and Vite. Shared package produces CommonJS and ESM outputs
and is a dependency of the three apps. API /health route exists; it was
not invoked and does not prove live database connectivity.

**Prepared:** repository-root .dockerignore for later root-context builds.
It excludes local node_modules, generated output/caches/test reports,
dotenv files, local SQLite files, Git/local tooling, logs and guide PDFs.
Source, workspace manifests, lockfile and Prisma schema/migrations remain
available to future Dockerfiles. No credential file contents were read.

**Not executed:** no Docker build/run, dependency installation, application
test, cloud operation, commit or push. No Dockerfiles are prepared yet.
Phase 1 is In progress, not complete.

**Next action:** briefly explain build context and .dockerignore, inspect
API runtime config/startup and Prisma needs, then prepare and teach its
Dockerfile. Learner runs build/start commands. Do not restart deferred
Phase 0 exercises or recreate the branch.


## 2026-12-08: Phase 1 - API Dockerfile prepared; build awaits learner

**Inspection:** API starts node dist/index.js, requires DATABASE_URL and
JWT_SECRET, and creates Redis clients at module load; REDIS_URL otherwise
defaults to localhost. No private dotenv or cloud account files were read.
Lockfile pins Prisma/client 5.22.0 and bcrypt 5.1.1. Shared package builds
both CommonJS/ESM outputs before API compilation. Prisma schema has the
default prisma-client-js generator and PostgreSQL datasource.

**Prepared:** apps/api/Dockerfile with Node 24 Bookworm slim, OpenSSL/CA
certificates and repository-pinned npm 11.12.1. Named stages separate the
base, API/shared dependency install, code build, production pruning and
non-root runtime. Python/make/g++ permit bcrypt compilation in the build
environment only. Manifests precede source for dependency-layer reuse.
Prisma's automatic postinstall generation is skipped until schema copy;
explicit generation then shared and API builds run in order. Runtime
copies production dependencies with workspace layout/nested dependencies,
generated Prisma Linux client and compiled outputs, and launches Node
directly as node user. A build-time import check verifies shared, bcrypt
and generated client availability without starting the app/database.

**Version-aware references checked:** official Node image variants support
Node 24 Bookworm slim on amd64 and arm64; Prisma 5.22.0 source confirms
OpenSSL detection, postinstall skip flag and generation's ignored missing
datasource environment values. Current Prisma 8 guidance is not applied
to this Prisma 5 repository. npm workspace/prune and Docker multi-stage
semantics were checked against primary documentation.

Sources: https://github.com/nodejs/docker-node/blob/main/versions.json
and https://github.com/nodejs/docker-node/blob/main/24/bookworm-slim/Dockerfile;
https://raw.githubusercontent.com/prisma/prisma/5.22.0/packages/get-platform/src/getPlatform.ts;
https://raw.githubusercontent.com/prisma/prisma/5.22.0/packages/client/scripts/postinstall.js;
https://raw.githubusercontent.com/prisma/prisma/5.22.0/packages/internals/src/get-generators/getGenerators.ts;
https://docs.npmjs.com/cli/npm-ci/;
https://docs.npmjs.com/cli/v11/commands/npm-prune/;
https://docs.docker.com/build/building/multi-stage/.

**Prepared versus verified:** source/lockfile review performed; Docker
build/run, dependency installation, runtime health, database connectivity,
migrations, seeds, cross-platform builds and cloud operations were NOT
executed. Final base-image tag/digest and runtime compatibility remain
to be observed from the learner build; native local ARM64 output is not
assumed deployable on amd64 GKE. No commit or push performed.

**Next action:** learner runs docker build -f apps/api/Dockerfile -t
showtime-api:phase1 . from repository root and reports success or a
redacted relevant error. Then verify isolated local API runtime/health;
web/admin Dockerfiles, NGINX and relative API/socket configuration remain.
Phase 1 stays In progress. Do not repeat deferred Phase 0 exercises.


## 2026-12-08: Phase 1 - local API image presence confirmed

**Learner evidence:** learner reported already building the image, then
shared a screenshot of docker image ls showtime-api:phase1. The listing
shows showtime-api:phase1 present with 381 MB disk usage. Exact build
command/log was not supplied. Image presence is confirmed; runtime
configuration, architecture, successful container start, database/Redis
connectivity and /health response are not yet verified. Do not rebuild
merely to repeat the completed image-creation step.

**Teaching support:** learner requested the complete flow with real
ShowTime examples after explanations remained unclear. Prepared
devops/visualizations/showtime-docker-flow.html, a ten-step educational
walkthrough using source-to-dist paths, the actual shared seat-hold
constant (300 seconds), generated Prisma client and /health route.
Interaction/desktop/mobile layout were checked in a local browser.
The walkthrough is a simulation, not Docker execution or proof of learner
mastery. No Docker learning commands were run by the assistant.

**Next action:** learner uses a narrowly formatted image inspect command
to show user, working directory, command and platform only. Do not request
environment values or full inspect output. Then prepare disposable local
runtime dependencies/settings and verify API container health. Existing
private/cloud databases are not targets for this check. Phase 1 remains
In progress; frontend images, NGINX and other phase checks remain.


## 2026-12-09: Phase 1 - image settings/network confirmed; local database prepared

**Learner confirmations:** targeted image settings match the expected
node user, working directory /app/apps/api and command node dist/index.js.
Platform was checked but no architecture value was reported; do not infer
ARM64/amd64. Learner then reported Done after docker network create
showtime-phase1-net. Network creation is learner-confirmed, not an
independent Docker inspection.

**Prepared, not executed:** devops/scripts/prepare-phase1-env.cjs generates
separate random local bootstrap-admin and application credentials and a
JWT secret into private files under devops/local/phase1. It never prints
secret values, reads existing secrets or overwrites existing files; a
partial existing set stops without changes. Settings files are owner-only.
Git and Docker ignore the whole devops/local directory. The private SQL
creates a non-superuser, non-createdb/non-createrole application role and
assigns only the dedicated lesson database to it. That SQL is not applied
automatically. Do not record actual generated values in any notes.

**Proposed learner commands:**

```sh
node devops/scripts/prepare-phase1-env.cjs
docker run -d --name showtime-phase1-postgres --network showtime-phase1-net --network-alias postgres --env-file devops/local/phase1/postgres/.env --mount type=volume,source=showtime-phase1-postgres-data,target=/var/lib/postgresql/data postgres:16-bookworm
```

These prepare local files and start a dedicated PostgreSQL 16 container
with persistent named storage and no published database port. No existing
cloud/Render database settings are used. The application role, Redis,
API container and readiness/health checks remain for subsequent steps.
If preparation/start fails or a container name already exists, inspect
that specific condition rather than deleting data or recreating settings.

**References checked 9 December:** official PostgreSQL image documents
POSTGRES_USER/PASSWORD/DB initialization on empty data directories and
/var/lib/postgresql/data for versions 17 and below. PostgreSQL 16 is still
supported. Sources: https://hub.docker.com/_/postgres and
https://www.postgresql.org/support/versioning/.

**Verification limits:** assistant performed repository/source review and
prepared files only. Helper, PostgreSQL start, named volume creation,
role SQL, Redis, API runtime, migrations and seeds were NOT run by the
assistant. No actual new local database is claimed until learner results.
Phase 1 remains In progress.


## 2026-12-09: Phase 1 - PostgreSQL ready; application role is next

**Observed local file metadata:** expected postgres/.env, api/.env and
postgres/create-app-role.sql under devops/local/phase1 all exist, each
with permissions 600. Their contents were not read. Exact helper terminal
output was not supplied; preserve the existing generated settings rather
than rerunning or rotating credentials.

**Learner result:** after the targeted Docker exec pg_isready command,
learner supplied /var/run/postgresql:5432 - accepting connections. This
confirms server readiness in the requested local container context.
It does not validate the app password, confirm database name/ownership,
create tables or prove a working booking flow. Docker resource creation
and mount details are learner-action context, not independent inspection.

**Prepared next command, not executed by assistant:**

```sh
docker exec -i showtime-phase1-postgres psql -U postgres -d postgres -v ON_ERROR_STOP=1 < devops/local/phase1/postgres/create-app-role.sql
```

The private transaction creates showtime_phase1_app with LOGIN but no
superuser, createdb, createrole, replication or bypassrls attribute, and
assigns ownership of only showtime_phase1. A database owner can manage its
own database; this is a lab owner role, not a minimal production DML-only
role or PostgreSQL administrator. No migration, seed, password printing
or private SQL read is performed by the assistant. Existing role/name
errors should be diagnosed, not fixed by dropping users/data or blindly
recreating private settings. Expected status lines are BEGIN, CREATE ROLE,
ALTER DATABASE, COMMIT. No role SQL success is yet claimed.

**Primary references checked:** PostgreSQL 16 CREATE ROLE and ALTER DATABASE
semantics, and pg_isready's explicit distinction between server status and
valid user/password/database values:
https://www.postgresql.org/docs/16/sql-createrole.html,
https://www.postgresql.org/docs/16/sql-alterdatabase.html,
https://www.postgresql.org/docs/16/app-pg-isready.html.

**Next action:** learner applies the private role SQL, then verify role
attributes/ownership before starting Redis and API. Phase 1 remains In
progress; API health, frontend images and remaining phase checks await.

## 2026-12-09: Phase 1 - API connections and initial frontends; relative routing prepared

**Learner confirmations:** role SQL reported done, followed by "expected
result" for the role/ownership query: LOGIN true, superuser/createdb/createrole
false and showtime_phase1 owned by showtime_phase1_app. API container startup
and /health were confirmed "working". Prisma SELECT 1 from the API container
was confirmed "connection ok". Redis start/PING and the API-to-Redis PING
were reported done; exact terminal output was not supplied. These are
learner reports, not assistant inspection of live containers.

**Initial frontend work:** assistant prepared apps/web/Dockerfile,
apps/admin/Dockerfile and devops/nginx/spa.conf. Each frontend installs its
own/shared workspace dependencies, builds shared before the app with Node
24/npm 11.12.1, and copies only dist into Nginx Alpine. The initial images
used absolute localhost API URLs. Generated Vite JS/declaration config
artifacts are excluded from the Docker context to avoid shadowing TS source.
Learner reported both image builds, container starts/browser opening and
direct /login refresh checks done. No build logs or browser screenshots
were supplied; app login and booking are not claimed functional.

**New changes prepared, not yet built or run:** frontend API defaults now
use /api and /api/admin; sockets default to the website origin. Explicit
VITE deployment overrides remain supported. Vite dev proxies preserve
local npm dev behavior. Frontend Docker build arguments default to relative
URLs. Shared Nginx template forwards /api/, /socket.io/ and /health to a
runtime API_UPSTREAM without stripping paths/query strings, supports
WebSocket upgrades, and retains SPA fallback, asset caching and gzip.
The official image substitutes only API_UPSTREAM and NGINX_RESOLVER;
Nginx variables stay intact. Defaults api:4000 and Docker DNS 127.0.0.11
must be overridden for different service names or DNS environments.

**Assistant checks:** git diff --check passed; TypeScript transpilation
syntax checks passed for five changed TS files (not full typecheck/build).
envsubst validation confirmed the template fills its two settings while
preserving Nginx variables. No local nginx binary is installed; nginx -t
and real HTTP/WebSocket behavior await the learner's revised containers.
No learning/Docker commands, migrations, seeds or secret reads were run
by the assistant. Tables/data and browser authentication remain unverified.

**Next action:** learner rebuilds web and admin images, then replaces only
the two stateless frontend containers, joining showtime-phase1-net and
setting API_UPSTREAM=showtime-phase1-api:4000, keeping loopback ports
5173/5174. Preserve API/PostgreSQL/Redis, private settings and database
volume. Check Nginx syntax, same-origin health/API JSON and Socket.IO,
SPA refresh, cache/gzip and Dockerfile understanding before phase Git/PR.
Phase 1 remains In progress. Existing Vercel/Render deployments are unchanged.

**Primary references checked:**
https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_pass,
https://nginx.org/en/docs/http/websocket.html,
https://raw.githubusercontent.com/nginx/docker-nginx/master/entrypoint/20-envsubst-on-templates.sh.


## 2026-12-09: Phase 1 - revised proxy checks reported; frontend serving checks next

**Learner reports:** replied done to revised web/admin image builds, replacement
of both stateless frontend containers on showtime-phase1-net with
API_UPSTREAM=showtime-phase1-api:4000, and /health through both frontend
ports. Subsequently replied done to the two unauthenticated /api/auth/me
and /api/admin/auth/me checks (expected JSON UNAUTHORIZED, HTTP 401),
Socket.IO polling through customer Nginx (expected Engine.IO opening
packet), and native WebSocket check from the API container through customer
Nginx, completing the default Socket.IO namespace handshake. Exact outputs
were not supplied; record these as learner-reported steps, not independently
observed live results. No booking, seat update delivery or authentication
success is inferred from these transport checks.

**Prepared:** devops/scripts/check-phase1-frontends.cjs uses built-in Node
fetch for read-only HTTP requests to local ports 5173 and 5174. It checks
HTML no-cache, direct /login fallback to entry HTML, real JavaScript asset
content type, immutable one-year asset caching, gzip and Vary, plus 404 for
a missing asset. Requests have eight-second timeouts. The script reads no
private settings, prints no response bodies and changes no application data.
Assistant ran node --check and git diff --check successfully, not the live
HTTP checks. Learner runs the checker next; expected final output is
All frontend serving checks passed. Diagnose any failure before proceeding.

**Remaining:** nginx -t in both frontends, browser verification of relative
API/socket addresses, Dockerfile understanding/review and phase Git/PR.
No migrations/seeds have been instructed; login/booking remain unverified.
Phase 1 remains In progress. Preserve the running API/PostgreSQL/Redis,
private settings and database volume. No cloud deployment changes were made.


## 2026-12-09: Phase 1 - remaining explanation deferred; proceed to commit and PR

**Learner confirmations:** frontend serving checker, both nginx -t commands
and browser relative API URL verification were each reported done. Exact
outputs were not supplied. Record the steps as learner-reported, not
independent live inspection or proof of complete application functionality.

**Learning checkpoint:** explained build-time/runtime, multi-stage builds,
Prisma client generation versus database schema creation, and RUN versus
CMD. Learner answered that containers need rebuilding after code changes;
clarified image rebuild followed by container recreation. No line-by-line
Dockerfile mastery is claimed. Learner explicitly asked to defer remaining
explanations and proceed directly to PR. Updated AGENTS.md, README and
handoff to preserve that preference. COPY/caching, permissions/settings
and remaining Dockerfile explanations remain due later. Full Phase 1
learning acceptance stays open; this does not block Git/PR.

**Read-only Git checks:** branch devops/phase-1-docker, latest commit 1039200,
no upstream shown. Phase implementation/docs remain uncommitted. Diff
whitespace check passed. All three generated private paths under devops/local
are ignored; git ls-files devops/local returned no tracked files. No private
contents were read. No cloud resources or existing Vercel/Render deployments
were changed. No migrations/seeds or successful booking/login checks claimed.

**Next, learner runs:** explicit staging, staged diff check/stat, commit,
push with upstream and one PR to main. Body: /private/tmp/showtime-phase1-pr.md.
None executed yet. Verify results and required checks before any later merge.
Status: PR pending; learning deferred. Preserve containers, private settings
and DB volume. Resume lessons when requested.


## 2026-12-09: Phase 1 PR merged and local main synchronized

**Independent GitHub evidence:** PR #2 is MERGED from devops/phase-1-docker
into main, head aae1710021bdc7f8707b9ee94c29bb2641860955, merge commit
d4a456bdc7ae3c7b3ed4ca6354b8bf732454fa3d. Merge time 2026-12-08 20:15:05 UTC
is 9 December IST. All three checks passed on that head: Vercel customer
frontend, Vercel admin and Vercel Preview Comments. These are preview
checks, not an automated Docker/integration test suite. No private local
settings appear in the PR file list.

**Independent local evidence after learner sync:** git status showed
main...origin/main with no changed files; latest commit d4a456b matches
GitHub's merge commit. Phase 1 implementation/Git workflow is merged.
Remaining Dockerfile learning is deferred at the learner's explicit request;
full learning acceptance is not claimed. Runtime checks remain learner
reports; no new container/cloud inventory, migrations or seeds were run.

**Documentation maintenance:** updated tracker, README and handoff and
regenerated the companion PDF after the clean-main check. These checkpoint
changes are local/uncommitted; carry them onto the upcoming Phase 2 branch.
Do not commit them directly to main or create a second Phase 1 PR.

**Next learner actions:** git switch -c devops/phase-2-compose, then docker
compose version. Neither has been executed or confirmed yet. Phase 2 is
Not started, with twelve implementation phases remaining plus deferred
lessons. Inspect migrations and plan isolated Compose data/settings before
writing stack/gateway configuration. Preserve Phase 1 containers/private
settings/data and Vercel/Render. Phase 2 acceptance still requires working
booking and live updates across two browser tabs, beyond health checks.

## 2026-12-09: Concept-first teaching and replacement interactive guide

**Learner feedback and scope:** learner reported following commands without
an overall understanding and needs a short, manager-explainable system flow.
Accepted the proposed phase overview, recurring customer/seat journey,
GUI-friendly actions, grouped milestones and concise presentation summaries.
Explicitly requested a new interactive, animated standalone HTML guide for
Phase 0 onward, deletion of the rejected earlier guide, and updates at phase
completion rather than after commands. Remaining deep lessons stay deferred;
no understanding/mastery is inferred from runtime acknowledgements.

**Prepared:** devops/visualizations/showtime-devops-map.html is a self-contained
offline guide with clickable Phase 0/1 components, finite play/pause and
next/previous request animations, customer/admin variants, website/health/
unauthenticated API examples and a clearly labelled conceptual seat-hold
example. Includes image/container/Compose comparison, actual changed files,
manager-ready summaries and planned Phase 2–13 outcomes. The guide makes no
live app requests, runs no commands and stores only view preferences locally.
Booking/tables/auth remain unverified. Removed showtime-docker-flow.html as
requested; older journal mentions remain historical. Added maintenance notes
in visualizations/README.md and updated AGENTS.md/README/CONTINUE.md.

**Verification:** JavaScript syntax and diff whitespace checks passed.
Local Playwright/Chrome checks covered all 14 phases, view tabs, component
selection, four scenarios, step boundaries, play/pause, admin switching,
keyboard activation and reduced-motion behavior. Widths 1440, 1024, 768, 390
and 320 were checked; an initial mobile overflow was found and fixed.
Desktop flow, concept/setup screens and mobile rendering were visually
reviewed. No JavaScript errors or external HTTP requests occurred. These
are guide UI tests, not app/container/cloud tests. Learner review is next.

**Current repo:** phase-2-compose branch independently verified at base
d4a456b; Compose version not yet reported. No Compose/gateway implementation
is prepared. Guide/docs edits and removal are local/uncommitted. PDF remains
the prior merge checkpoint; per the newly accepted batching cadence, fold
these notes into it at the next phase boundary/session wrap-up or explicit
request, rather than rebuilding after each small change. Next: learner opens
and reviews the replacement guide; then concept-first Phase 2 preparation.

## 2026-12-09: Guide accepted; use spoken Bengali and more English

Learner accepted the replacement guide and requested everyday spoken Bengali
with more English instead of formal Bengali words. Updated guide wording,
labels and accessible descriptions (for example Related files and check),
plus AGENTS.md, handoff and guide maintenance notes. Flow/control behavior
is unchanged. JavaScript syntax, diff checks and existing local browser
interaction/responsive checks passed; the updated concept screen was visually
reviewed. No app/container/cloud commands were run. PDF update remains batched.
Next: concept-first Phase 2 preparation; Compose version is still unconfirmed.
Do not require another guide approval or treat acceptance as topic mastery.


## 2026-12-09: Phase 2 Compose files prepared; local settings validation next

**Learner result:** Compose version 5.8.1 reported. Existing phase-2-compose
branch already verified; no repeat setup needed. Accepted concept-first,
casual Bengali/English teaching and the replacement guide.

**Prepared files:** docker-compose.yml defines isolated showtime-phase2
project/network/Postgres+Redis volumes, healthy dependencies, one-off migrate
job, compiled API, web/admin and a single loopback-port-80 gateway. A tools
profile adds explicit demo seed only. Added gateway.conf routing localhost
and admin.localhost by host, API/socket paths directly to API with upgrade
support. Added API tooling build target; final non-root runtime remains.

prepare-phase2-env.cjs prepares four ignored owner-only files with generated
separate admin/app/demo credentials, preserves complete existing settings,
refuses partial state and prints no values. Public init-phase2-postgres.sh
creates the limited lab role on empty PG storage; TCP health avoids init's
temporary socket-only server. migrate deploy applies checked-in history,
not reset/db push. seed-phase2.cjs guards the dedicated DB/marker/passwords,
uses a transaction/advisory lock, creates two demo accounts/movie/screen/18
seats/seven future shows, never deletes data, refuses nonempty unrelated app
data and preserves an existing fixture. Existing seed.ts was deliberately
not used because it deletes app records and fetches external movie data.
Added PHASE-2.md with the flow, intended commands and acceptance checks.

**Local-only settings:** compiled API uses NODE_ENV=development for local
HTTP Lax/non-Secure cookies; production image default remains unchanged.
No third-party payment/email keys; later booking uses the mock payment path.
Phase 1 containers/network/volume and Render/GCP data are not targets.

**Assistant checks:** JS and shell syntax, diff checks and js-yaml parsing
passed; confirmed migration gate, opt-in seed and single published service.
Bundled Python lacked yaml; used existing js-yaml instead. Helper tests ran
only in an isolated temporary directory: mode 600, no overwrite, partial
state refusal; test directory removed. Seed target/password guards rejected
invalid cases in a VM mock before any DB client construction. No real local
settings read/generated, Docker command, migration or seed was run by the
assistant. Real migration application/fixture/runtime behavior remains untested.

**Exact next learner action:** run prepare-phase2-env.cjs then docker compose
config --quiet. After success, build/up and inspect job/container status,
then explicit demo seed and browser booking/live-update/persistence checks.
Files are prepared, not deployed; Phase 2 stays In progress. HTML/PDF updates
remain batched at the agreed boundary. Official references consulted:
https://docs.docker.com/compose/how-tos/startup-order/ and Prisma migrate
workflow docs; repo uses Prisma 5, so no v7 config/API upgrade was introduced.

## 2026-12-09: Phase 2 startup stopped at PostgreSQL exit 126

Learner reported private-settings/config step done, then supplied compose
ps -a after build/up: postgres Exited (126), redis healthy; migrate, API,
web, admin and gateway Created. Images are listed, but no full build log,
migration or app startup success is claimed. Dependencies correctly prevent
the app from proceeding while PostgreSQL is unavailable.

Public init script is mode 644 with valid bash syntax. Official PostgreSQL
entrypoint sources non-executable .sh files; mode alone does not explain
this failure. Need the specific startup error from PostgreSQL container logs
before changing implementation. No Docker commands were run by the assistant,
no permissions changed and no settings/data/volumes were removed. Next learner
action: Docker Desktop showtime-phase2 postgres container Logs, report only
relevant error line with any private values redacted. Phase 2 remains open.


## 2026-12-09: Permission error identified; SQL init and non-destructive recovery prepared

Screenshot shows PostgreSQL 16.16 on aarch64 initializing PGDATA, starting
its temporary socket server and CREATE DATABASE, then entrypoint trying
running /docker-entrypoint-initdb.d/01-app-role.sh and failing /bin/bash:
bad interpreter: Permission denied. It does not establish the underlying
host/filesystem security cause; it confirms executable script startup failed.
Role initialization did not complete; restart alone skips init on existing
PGDATA. No data loss or successful migration is inferred.

Replaced public .sh with init-phase2-postgres.sql and updated the read-only
Compose mount. psql getenv reads APP_DB_PASSWORD without printing it. SQL
guards target DB/admin and minimum password length, serializes setup,
creates the app role only if missing, preserves existing password, enforces
limited role flags and assigns only the lab DB owner in a transaction.
No delete/reset/credential rotation. YAML/mount and diff checks passed;
PostgreSQL 16 documentation confirms getenv/gset/if support. SQL has not
been executed/validated against a running database by the assistant.

Prepared learner recovery: up -d --wait postgres, then explicit psql -X -f
of the new init SQL against showtime_phase2. Expect healthy and COMMIT;
then resume up -d and verify migrate exit 0. Updated PHASE-2.md and handoff.
No Docker commands, SQL or private settings reads were run by assistant.
Runtime recovery remains pending. No HTML/PDF update for this command-level fix.


## 2026-12-09: Phase 2 stack starts after recovery; demo data next

Learner supplied up/ps output: postgres/redis/API healthy, migration Exited
(0), web/admin running and gateway running with health starting. Gateway
publishes only 127.0.0.1:80. This confirms the migration job completed and
startup gate passed after recovery; it does not verify app booking/auth or
claim gateway health has passed. No new assistant Docker/SQL execution.

Next learner command: docker compose --profile tools run --rm seed.
Reviewed dedicated-target/empty-data guards and opt-in job configuration;
no source change to the seed was needed. Seed not yet run/confirmed. Then
verify website/admin routing, private demo logins, two-session holds/live
updates, mock booking and persistence. No HTML/PDF regeneration for this
individual runtime milestone; Phase 2 acceptance remains pending.

## 2026-12-09: Guest booking and live booked-seat update observed

Learner reported demo seed, customer/admin login/data display, and two-session
hold/release checks working. Then explicitly delegated the booking check to
the assistant. No logged-in session was available in the accessible browser;
learner chose guest booking rather than sharing private demo credentials.

Using native Chrome UI, assistant opened the demo movie/show for 10 December
2026 at 18:00, with an independent normal and Incognito session. In Incognito,
selected A1, entered fictional guest data, verified the screen explicitly
said mocked checkout and failure simulation was off, and confirmed one test
booking. Accessibility UI showed Booking confirmed, reference SHOW-M8QAR6,
A1 (SILVER), total 150 INR. No real payment or email delivery is claimed.
After closing only the assistant-created Incognito session, the already-open
normal seat map showed A1 Already booked and disabled without manual reload.
This directly observes booking confirmation and a cross-session seat update.

Browser connector was unavailable; native UI was used. Some native actions
and screenshots lagged the accessibility state; fresh reads/keyboard focus
were used, without injecting scripts, reading browser secrets or private
settings. Find Booking action was interrupted; learner then explicitly said
no further check was needed and confirmed it worked. Record lookup as
learner-confirmed, not assistant-verified. My Bookings was not tested because
this was guest checkout. No private credential files were read.

Stopped browser actions as requested. Restart/recreation persistence and
remaining idempotency/recovery checks, Phase 2 map/PDF boundary update and
Git/PR remain. No stack restart or data deletion was performed; Phase 2 is
not marked complete. Current booking is test data in the dedicated local DB.

## 2026-12-09: Phase 2 runtime checkpoint, guide update and PR #3

**Learner confirmation:** restart persistence checked; requested guide and
PR update. This authorizes assistant Git/PR work for this phase. Exact restart
commands/logs were not supplied; record persistence as learner-confirmed,
not independently proven container recreation or backup restoration.
Find Booking remains learner-confirmed; no further lookup testing was done.

**Assistant verification:** docker compose config --quiet passed. Fresh
compose ps -a showed gateway/API/Postgres/Redis healthy, web/admin running
and migrate Exited (0). Gateway, web and admin nginx -t passed. Repeated
docker compose --profile tools run --rm seed: migration completed again and
seed reported existing data kept unchanged. Before/after counts were users 2,
movies 1, shows 7, bookings 1 and booked-seat records 1. Count output contained
no personal records or credentials. No reset, data deletion or secret reads.

**Phase 2 acceptance:** local startup, migrations, routing, demo data, guest
mock booking and cross-session live booked-seat update checked. Login and
hold/release are learner-confirmed; guest checkout did not test My Bookings.
Phase 0/1 deferred lessons remain deferred; no topic mastery, real payment,
email delivery, automated full test suite or cloud deployment is claimed.

**Guide/docs:** replaced the rejected old HTML with the standalone offline
map. Phase 2 now has its actual gateway, migration/startup dependency flow,
API/Redis/Postgres/volume connections, booking/restart examples, changed files
and manager summary. Phase 0/1 remain historical snapshots, 3–13 planned.
Guide tests passed: all 14 phases, tabs, node details, Phase 0–2 scenarios,
step boundaries, play/pause, customer/admin switching, keyboard activation,
reduced motion and widths 1440/1024/768/390/320; no JavaScript errors or
external requests. Desktop/mobile visuals reviewed. Updated PHASE-2.md,
README and handoff; PDF regenerated at this agreed boundary. Teaching
preferences and the update cadence are preserved in AGENTS.md.

**Git:** implementation/map commit 2153ca2 pushed on devops/phase-2-compose.
Opened [PR #3](https://github.com/tsaha02/showtime/pull/3) against main as a
draft while finishing checkpoint/PDF notes; review readiness and checks must
be read from GitHub rather than inferred from this historical entry. Private
devops/local files remain ignored and absent from the commit. Main matched
the branch base d4a456b before the first Phase 2 commit. No merge performed.

**Resume:** review PR #3 and its checks, then learner merges through GitHub.
After verified merge, sync main and create one separate Phase 3 branch for
CI/build/auth/booking/concurrency checks. Do not repeat setup, recovery, seed,
booking or persistence merely to manufacture progress. Keep local test data
and Vercel/Render running; do not delete Phase 1 resources. No live cloud
inventory or cost check was performed in this session. Time spent was not
measured; do not infer an elapsed day number from the six-hour schedule.
