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
- Phase 2: local runtime acceptance checked; PR review/merge pending.
  Branch devops/phase-2-compose, initial implementation commit 2153ca2,
  [PR #3](https://github.com/tsaha02/showtime/pull/3), base main.
  Guide/checkpoint/PDF changes travel on the same phase branch. Read current
  GitHub draft/check/merge state; do not assume the PR has been merged.
- Phases 3–13: not started. Eleven implementation phases remain after the
  Phase 2 PR closes, plus explicitly deferred learning. No mastery claim.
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

1. Read current git status and PR #3 details/checks. Finish any outstanding
   documentation/PR readiness work only if the current state requires it.
   No repeat setup, SQL recovery, seed, booking or persistence test is needed
   without a new failure. Do not infer demonstrated understanding from done.
2. Learner reviews/merges PR #3 in GitHub after checks pass; assistant does
   not merge without delegation. Verify merge, sync main, then create one
   Phase 3 branch. Do not start Phase 3 implementation on the Phase 2 branch.
3. Give a short Phase 3 brief: current local stack works; next add automatic
   PR build/tests so changes are checked before merge. Inspect existing tests
   before proposing CI. Preserve booking/auth/concurrency/security checks.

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
