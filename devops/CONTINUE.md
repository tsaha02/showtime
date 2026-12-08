# Continue the ShowTime DevOps learning track

This file is the handoff for a new chat or interrupted session. Keep it
in the repository so the learning history does not depend on chat history.

## Paste this into a new chat

> Continue my ShowTime DevOps learning track. Read AGENTS.md,
> devops/CONTINUE.md, devops/README.md, and the latest devops/JOURNAL.md
> entries. Check the repository state, summarize the verified checkpoint,
> and guide me through the next unfinished step. I am working six hours
> daily toward a 14-working-day target. Preserve learning and checks,
> including items I explicitly deferred for later; do not restart them now.
> Explain files and commands; I run the learning/deployment commands.

Open this repository in the new session, or provide these files and the
relevant project files if the repository is unavailable there. Keep a
backup or push commits to your own remote when ready; a local commit alone
is not a remote backup. Never include `.env` files or secret values.

## Current checkpoint

- Last updated: 9 December 2026 (Asia/Kolkata).
- Objective: learn DevOps by migrating ShowTime from Vercel/Render to GCP.
- Agreed pace: six focused hours daily, preferably two three-hour blocks.
- Progress updates requested on 6 December: after each completed step,
  state what was finished, the next small action and remaining phase work.
  All five setup checklist items are complete; initial cost estimate and
  cleanup plan are recorded. Learner explicitly deferred further exercises,
  explanations and recap for now on 8 December. Setup and Git workflow are
  verified complete and PR #1 is merged. Record remaining learning as
  deferred, not completed; do not request those results now.
- Teaching preference (explicit learner feedback): previous explanations
  were too technical and hard to follow. Use one idea at a time, plain words,
  a familiar example, then a concrete ShowTime example and a small practical
  step with expected results. Define terms first; avoid jargon-heavy command
  batches and frequent quizzes. If unsure, re-explain differently with a
  worked example. Use a natural Bengali-English mix. On 8 December the
  learner specifically requested all remaining Phase 0 explanation and
  local exercises in one response, with Git work in the next prompt.
  Read the Teaching method section in root AGENTS.md.
- Target: 14 working days / 84 hours, with extra days when needed.
  Day 1 started on 4 December 2026. Follow the schedule in `README.md`.
- Implementation status: Phase 0 **setup/Git done; learning deferred**;
  Phase 1 **PR pending; learning deferred**; phases 2–13 Not started. Thirteen implementation
  phases remain including current Phase 1. Full Phase 0 learning acceptance
  is not claimed.
- Current branch: `devops/phase-1-docker`, verified locally. Latest commit: `1039200`
  (`Merge pull request #1 from tsaha02/devops/phase-0-setup`). No upstream
  is shown for the new phase branch yet. Phase 0 learning-notes commit
  `8f61aef` is included. Do not repeat branch creation.
- Repository: `tsaha02/showtime`, default branch `main`.
- PR [#1](https://github.com/tsaha02/showtime/pull/1) verified through GitHub
  CLI: MERGED on 8 December IST, head `devops/phase-0-setup`, base `main`,
  merge commit matches local main. All three Vercel checks passed on
  head `8f61aef` before merge. Do not recreate, ready or merge PR #1 again.
- Tool inventory and GitHub authentication were verified during Phase 0.
  Docker hello-world passed; the API image now exists. Exact versions,
  resolved setup errors and earlier evidence are in JOURNAL.md. Do not
  repeat installation, account setup or authentication without a new issue.
- GCP checkpoint is learner-reported, not a live inventory: intended
  organization/project and billing linkage confirmed; CLI project corrected
  privately; defaults asia-south1 and asia-south1-a. Trial screenshot expires
  5 March 2027. Credit balance remains private and is not a current quote.
- Budget is learner-confirmed: monthly INR 10,000, alerts-only, one project,
  all services, actual-spend thresholds 25/50/75/100%, billing emails enabled.
  Promotional-credit exclusion was instructed, not independently inspected.
  Alerts do not cap spending. Do not repeat the budget wizard.
- Do not request identifiers, account emails, secret values or raw account
  configuration; do not inspect cloud credentials/config to recover them.
  No cloud compute/database/cluster was created by this learning exercise;
  current live resources are not independently inventoried.
- Phase 1 source/config, visualization and documentation changes remain
  local/uncommitted. Three private local settings files are present with
  mode 600 (metadata checked; contents not read). Learner supplied PostgreSQL
  accepting-connections output. Learner confirmed expected app-role/ownership
  results, API health and database connection success. Redis and both frontend
  build/run/refresh steps were reported done without raw output. Revised
  builds, proxy/API/Socket.IO, serving checks, nginx validation and browser
  routing checks were subsequently reported done. Remaining Dockerfile
  explanations were explicitly deferred on 9 December to proceed with PR.
  Stage/commit/push and PR creation are next; none is yet claimed complete.

## Exact next action: Phase 1 Docker

1. Phase 0 setup/Git is verified: PR #1 merged, main 1039200, head
   8f61aef passed three Vercel checks. Do not repeat setup, calculator,
   branch creation or PR #1 work. Deferred lessons remain deferred.
2. Initial estimate is recorded in README.md and the 8 December journal:
   calculator gross USD 122.78; conditional GKE base 44.96; initial budget
   about 60/month with allowances. Recheck actual design, prices and credit
   eligibility before deployment; these figures are not a cap.
3. Learner reported no real cloud VM/SQL/cluster creation. No cloud
   inventory or deletion was performed. Preserve project/budget setup,
   Vercel/Render and recovery data; do not request private identifiers.
4. Current branch devops/phase-1-docker is already verified. Workspace
   scripts and TypeScript/Vite configs were inspected. Root .dockerignore
   is prepared, excluding local dependencies/output, dotenv/local DB files,
   history/tooling/logs and guide PDFs. apps/api/Dockerfile is now prepared:
   Node 24 Bookworm slim/OpenSSL, npm 11.12.1, scoped API/shared install,
   explicit Prisma 5 generation, shared-before-API compilation, separate
   production dependency pruning and non-root runtime. Workspace-local
   dependencies and generated Linux client are preserved. Learner reports
   building the API image. Screenshot on 8 December confirms local image
   showtime-api:phase1 with disk usage 381 MB. Do not repeat the build.
   Learner subsequently confirmed the targeted startup settings match
   (node user, /app/apps/api, node dist/index.js). Exact architecture was
   not reported. Network showtime-phase1-net creation is learner-confirmed
   on 9 December; do not repeat it. PostgreSQL readiness output supplied:
   /var/run/postgresql:5432 - accepting connections. This proves server
   readiness. Subsequently learner confirmed role-check expected results,
   API /health working and Prisma SELECT 1 connection OK. Redis start/PING
   and API-to-Redis check were reported done, without exact output. Never
   request full inspect/Config.Env output. Do not repeat these setup steps.
5. Exact next action: learner stages the explicit Phase 1 source/config/docs
   paths, checks git diff --cached --check and --stat, commits, pushes
   devops/phase-1-docker with -u, then opens one PR to main. Do not repeat
   branch creation or PR #1. PR title/body are prepared at
   /private/tmp/showtime-phase1-pr.md (temporary; recreate if unavailable).
   No commit, push, new PR or merge is claimed yet. Verify after results;
   check required CI/preview statuses before any later merge.
   Learner replied done to frontend serving checker, both nginx -t commands,
   and browser relative URL verification. Exact outputs were not supplied;
   do not turn these reports into independent inspection or demonstrated
   mastery. WebSocket/polling and API/database checks are recorded above.
   Basic build/runtime and RUN/CMD explanations were given; learner said
   containers need rebuilding, clarified to rebuild image/recreate container.
   Remaining Dockerfile lines, COPY/caching, permissions and settings review
   were explicitly deferred on 9 December. Do not require lessons or a quiz
   before this PR, and do not mark full learning acceptance complete.
   Both frontends default to relative API/socket URLs with explicit VITE
   overrides retained. Nginx template runtime upstream in this lab is
   showtime-phase1-api:4000, Docker DNS 127.0.0.11; frontend ports 5173/5174.
   Default api:4000 needs an api service/alias. Existing containers/settings
   are reported running; do not rebuild/recreate without a new issue.
   No migrations/seeds or successful booking/auth checks are claimed.
   Preserve API/PostgreSQL/Redis and DB volume showtime-phase1-postgres-data;
   actual mounts not independently inspected. devops/local is ignored and
   untracked (paths checked, no secret contents read). Do not rerun helper,
   role SQL or rotate credentials.
6. Carry local handoff/status/PDF edits into this phase's commit. Phase 1
   remains open for deferred learning. Disk-type lesson is still due in Phase 5 before
   real VM creation. Use Bengali-English teaching and factual step updates.

## Handoff checklist for every future session

Record the current phase/day, branch/commit/PR, prepared versus executed
work, evidence, blockers, running resources, cleanup and exact next action.
Keep detailed commands/errors in JOURNAL.md and this handoff concise enough
to resume without chat history. Verify disagreements before repeating work;
never infer cloud deployment from files or include secret values in notes.
