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

## Current checkpoint: 9 December 2026, Asia/Kolkata

- Phase 0: setup/Git done, PR #1 merged; deeper learning deferred.
- Phase 1: implementation merged in PR #2, base main d4a456b; remaining
  Dockerfile explanations deferred. Do not repeat branch creation or PR #2.
- Phase 2: local runtime acceptance checked; implementation merged in
  [PR #3](https://github.com/tsaha02/showtime/pull/3), independently verified.
  Head 6dec199 passed all three Vercel/preview checks; merge 392b536.
  Local main and origin/main were independently verified synced and clean.
- Phase 3: in progress on verified branch devops/phase-3-ci at base 392b536.
  .github/workflows/ci.yml prepared: quality/build plus isolated auth/booking/
  concurrency job. Learner supplied passing local lint 5/5, typecheck 5/5,
  build 4/4. Supplied full behaviour log verifies all PASS, tests exit 0 and
  scoped cleanup. Initial image scan ran and failed: API 81 HIGH/4 CRITICAL,
  web/admin each 13 HIGH/0 CRITICAL. Saved reports reviewed. Security fixes
  prepared. Bcrypt 6.0.0/compression 1.8.2/body-parser 1.20.9/proxy-addr 2.0.8/
  engine.io 6.6.13/adapter 2.5.9 resolved; read-only API-scoped npm ls verifies
  both engine/adapter paths now use ws 8.23.1. No further install/update needed.
  Fresh grouped local validation completed: saved behaviour run/cleanup both
  exit 0, all seven input hashes matched; fresh three-image scan reports all
  0 HIGH/0 CRITICAL. These are the green baseline before deliberate demos.
  Draft PR #4 is open; run 48296002453 on 13655c3 failed at intended TS2322.
  Behaviour/images skipped because quality failed. Type-error red proof is
  observed; probe removal pushed as 82f39a6. Corrected run 48296988821 is
  green for all three CI jobs plus three Vercel/preview checks. Behaviour
  artifact confirms test/cleanup exit 0, demo off, all seven inputs match.
  Learner's main protection independently verified: all three CI checks bound
  to GitHub Actions, strict/up-to-date true, enforce_admins true, PR required
  with 0 approvals; force pushes/deletions/lock off. Negative demo pushed as
  114d16a; run 48299550764 confirms quality success, intended DB-race failure
  (two commits), images skipped, demo true/test exit 1/cleanup 0. PR remains
  ready (isDraft false), same head 114d16a and mergeStateStatus BLOCKED.
  Strict required checks/admin enforcement rechecked. Blocking proof is done;
  temporary workflow env/comment now removed locally, correction not pushed.
  Commit 13655c3 pushed on devops/phase-3-ci; remote branch SHA verified.
  PR: https://github.com/tsaha02/showtime/pull/4 (draft). Do not create another.
  See PHASE-3.md. Do not repeat branch creation, merge or main sync.
- Phases 4–13: not started; Phase 3 still open, plus deferred learning.
- Learner explicitly delegated guide update and PR work to the assistant
  on 9 December. This does not authorize merging or cloud deployment.

## What has been checked

- Compose 5.8.1 is learner-reported. The learner built/started the stack and
  recovered the observed shell-init permission failure using the new public
  SQL init. Supplied output showed migration exit 0 and healthy dependencies.
- Assistant later checked quiet Compose validation, healthy gateway/API/
  Postgres/Redis, web/admin running, migrate Exited (0), and nginx -t for
  gateway/web/admin. Health is not a substitute for the booking checks below.
- Demo seed/login/data and two-session hold/release are learner-confirmed.
  Assistant directly observed guest mock booking SHOW-M8QAR6, seat A1, demo
  show 10 December 2026 at 18:00, then A1 booked/disabled in an already-open
  other session without a manual refresh. No real payment/email claim.
- Find Booking and restart persistence are learner-confirmed. Learner stopped
  further lookup testing; do not reopen it. Exact restart commands/logs were
  not supplied; recreation/backup restoration were not independently checked.
  My Bookings was not tested because guest checkout was chosen.
- Assistant repeated the opt-in seed; migration succeeded again and existing
  fixture was preserved. Before/after counts: users 2, movies 1, shows 7,
  bookings 1, booked-seat records 1. Keep these records; no reset or volume deletion.
- Private devops/local files are ignored/untracked. Assistant did not read
  their contents or local cloud credentials. No new cloud deployment/inventory.

## Current implementation and guide

- docker-compose.yml: dedicated showtime-phase2 project/network and named
  PostgreSQL/Redis volumes. Only gateway publishes 127.0.0.1:80. PostgreSQL
  health gates migrate deploy; migration success and Redis health gate API.
  Web/admin then gateway start. Explicit tools profile contains the demo seed.
- devops/nginx/gateway.conf: localhost -> customer web, admin.localhost ->
  admin; /api and /socket.io -> api:4000. Frontend Nginx serves built files.
- Public SQL initializes the limited app role on empty storage; explicit
  recovery already performed after partial PG initialization. No automatic
  reset, destructive old seed or credential rotation. See PHASE-2.md.
- API runs compiled code with local HTTP cookie behavior in Compose;
  deployed image production defaults are retained. No third-party keys.
- Offline interactive guide: devops/visualizations/showtime-devops-map.html.
  Actual Phase 0–2 flows, booking/startup/restart examples, clickable parts,
  changed files and manager summaries; 3–13 remain roadmap. Animations explain
  connections and do not run commands or contact the real app. Old rejected
  showtime-docker-flow.html removed at request; do not recreate it.
- Browser checks passed for all phases/controls, desktop/mobile widths,
  keyboard and reduced motion, without external requests/JavaScript errors.
  Phase-boundary PDF regeneration accompanies these notes.

## Exact next action

1. Learner git add -u, commit and git push the prepared workflow correction
   and progress notes. Do not repeat Ready for review, protection setup,
   type probe or negative demo. PR #4 stays the same; remote negative head
   remains 114d16a until this push. Temporary demo env/comment removed locally.
2. Inspect the corrected CI head: require all three jobs green, behaviour
   report demo false/test 0/cleanup 0 and three-image scan pass. No correction
   run yet; do not claim that the demonstration has returned to green.
   Negative capability remains guarded/default-off; no real schema/migration
   or Phase 2 data change. A fresh disposable DB recreates the normal index.
3. Ready-state blocking proof is verified: isDraft false, conflict-free
   mergeable true, mergeStateStatus BLOCKED, failed required behaviour check,
   strict settings/admin enforcement true. After corrected green, finish
   phase map/PDF/PR notes, commit/push them and await final head checks before
   learner merge. No settings or merge performed by assistant.
4. Green baseline evidence: behaviour-runs/2026-12-09T10-45-19-107Z-a0bb0f72
   and image-scans/2026-12-09T10-49-46-056Z-487b41b6 under devops/local/ci/.
   Tests/cleanup exit 0, all inputs matched when reviewed; API/web/admin
   scans 0 HIGH/0 CRITICAL. After adding demo hooks/probe, current files
   differ intentionally; GitHub green validation is still required.
   API now builds/runs on Node 24 Alpine 3.24 with OpenSSL 3, OS upgrades
   and no npm/Yarn/Corepack in runtime. Tooling retains installers. Frontend
   runtime apk upgrades prepared. New synthetic bcrypt 5 -> 6 comparison
   test protects legacy hash compatibility; no real passwords/DB read.
   These fixes are prepared, not evidence that scan is green. Then rerun
   npm run scan:images and read saved reports; no blanket ignore/bypass.
   Never repeat Phase 2 setup, reset or touch its data for these checks.
5. Finish four Phase 3 milestones in PHASE-3.md: code checks/build, isolated
   auth/booking/race tests, image builds/scans + Dependabot, deliberate
   failures/fixes + required checks. First two local check milestones passed;
   first three local validations passed; GitHub demos/enforcement pending.
6. race-test.ts is now guarded/assertion-based, uses new UUID-scoped fixtures
   and exercises actual Redis hold service plus concurrent DB transactions.
   suite.cjs adds HTTP auth/admin/booking/guest/payment-failure assertions.
   Learner's pasted output confirms 12 migrations, all six PASS lines,
   tests exit 0 and cleanup; duplicate-key error is the expected loser.
   Never target Phase 2, Render or cloud data. No commit/push/GitHub run yet.
   Generated Vite diffs reviewed: match existing source .ts proxy settings;
   tsbuildinfo is build cache. Remove only Git tracking as noted above.
   Weekly Dependabot config and image security workflow job are prepared,
   not activated on main yet. No automatic merge or protection change.
7. Original failed scan: devops/local/ci/image-scans/2026-12-09T10-13-49-398Z-ccdd0472/.
   Review only known report JSON, never private settings nearby. They show
   old Debian OS, app packages and npm's bundled tools in the runtime.
   Parser/gate still blocks HIGH/CRITICAL including unfixed and failures.
8. Keep map/PDF updates batched at the Phase 3 boundary. Markdown records
   this preparation milestone; current PDF remains the Phase 2 PR checkpoint.

## Teaching, privacy and resource continuity

- Use an overall phase brief: current setup, change, reason and visible result.
  Prefer Docker Desktop/GitHub UI where clearer. Group related actions;
  defer flag-level detail. Give a short manager-ready summary at phase end.
- Use everyday Bengali-English, more English words; avoid formal translations.
  Explain one connection at a time. Deferred Phase 0/1 lessons remain open.
- Keep concise Markdown checkpoints at milestones/pauses. Update the HTML
  at phase completion or explicit request; batch PDF then or at wrap-up.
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

At each pause record evidence, branch/PR, blockers, running resources and
exact next action. Separate prepared files, learner reports and observed results.
