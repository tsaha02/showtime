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
- Phase 1: implementation merged in PR #2 (d4a456b); Dockerfile lessons deferred.
- Phase 2: implementation/runtime checked, PR #3 merged (392b536). Main sync
  was verified before the Phase 3 branch. Preserve the existing local fixture.
- Phase 3: all four implementation acceptance milestones verified on
  devops/phase-3-ci. [PR #4](https://github.com/tsaha02/showtime/pull/4) is OPEN
  and ready for review, not merged. Implementation head e8883db is fully green
  in [run 48304688293](https://github.com/tsaha02/showtime/actions/runs/48304688293).
  Quality, auth/booking/concurrency and runtime security passed, plus three
  Vercel/preview checks; mergeStateStatus was CLEAN at this head.
- Final guide/progress/PDF changes are prepared on this same branch.
  They need learner review, commit/push and checks on that final head before
  learner merge. Do not recreate PR #4 or repeat the demonstrations.
- Phases 4–13: ten future phases, not started. Do not begin provisioning merely
  because CI is green. Phase 3 PR close/main sync comes first.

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
Dependabot weekly npm/Actions/Docker config takes effect after merge to main;
no auto-merge. Generated Vite outputs are ignored/untracked; .ts source remains.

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
  actual Phase 0–3 flows, clickable CI stages, both failure scenarios, related
  files and manager summaries. Phase 4–13 remains roadmap. Animations explain
  recorded work; they do not execute commands or inspect live infrastructure.
  The rejected showtime-docker-flow.html stays deleted.

## Exact next action

1. Review the Phase 3 map, concise Markdown handoff and regenerated PDF
   on this branch. Learner stages reviewed files, commits and pushes. The
   implementation correction is already pushed; do not repeat that commit.
2. Update the existing PR #4 description to the final scope/evidence. A prepared
   body is available during this session at /private/tmp/showtime-phase3-pr.md;
   if that temporary file is gone, reconstruct it from PHASE-3.md. The learner
   runs Git/PR mutation commands; no assistant merge/settings change.
3. Inspect PR head and all six checks on the final documentation commit. Require
   the three exact CI jobs green and strict/admin protection still active.
   A prior green implementation head is not proof the new final head passed.
4. Learner reviews and merges PR #4 using GitHub UI only after final green.
   Verify actual merge, then learner syncs main. Create a separate Phase 4
   branch only then. Record merge SHA/main sync; do not assume either happened.
5. Next phase brief: local images currently stay on this computer; Phase 4
   introduces GCP foundations and Artifact Registry to store private images.
   Recheck cost/design/current requirements before cloud commands. No cloud
   deployment, image publication or Phase 4 acceptance is claimed here.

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
