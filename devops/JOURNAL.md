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
| 0 | Tools, Linux/networking, cost controls, Git workflow | In progress | | |
| 1 | Docker | Not started | | |
| 2 | Docker Compose | Not started | | |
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
