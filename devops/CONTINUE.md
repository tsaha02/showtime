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

## Current checkpoint: 10 December 2026, Asia/Kolkata

- Phase 0: setup/Git done, PR #1 merged; deeper learning deferred.
- Phase 1: implementation merged in PR #2 (d4a456b); Dockerfile lessons deferred.
- Phase 2: implementation/runtime checked, PR #3 merged (392b536). Main sync
  was verified before the Phase 3 branch. Preserve the existing local fixture.
- Phase 3: all four implementation acceptance milestones verified and
  [PR #4](https://github.com/tsaha02/showtime/pull/4) MERGED on 9 December.
  Final documentation head 0958a8e passed all six PR checks in
  [run 48318004139](https://github.com/tsaha02/showtime/actions/runs/48318004139).
  Merge commit: 45c11fc58cb8e9fe911e64a74c24acc6f4f4af00.
- Local main/origin main were verified synced at 45c11fc before learner
  created devops/phase-4-gcp. Learner committed/pushed Phase 4 as 857de8f;
  remote branch SHA was verified. [PR #14](https://github.com/tsaha02/showtime/pull/14)
  is OPEN, ready for review (not draft), base main, head 857de8f. Assistant performs no
  learning/deployment/Git mutations without delegation; learner runs them.
- Main CI 48340216609 passed all three jobs. No repeat of Phase 3 checks,
  demonstrations, branch creation or main sync needed.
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
- Remaining Phase 4 wrap-up: billing follow-up, foundations/manager recap reference, learner guide review and
  final progress checkpoint and final-head CI/merge. PR description is added.
  Practical image checks passed;
  do not mark all learning/phase acceptance complete from acknowledgements.
- Phases 5–13 remain unstarted. Vercel/Render and local fixtures stay intact.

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
Dependabot weekly npm/Actions/Docker config is now merged on main;
no update PR or scheduled execution has been verified and no auto-merge is configured. Generated Vite outputs are ignored/untracked; .ts source remains.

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

## Exact next action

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
4. Phase files were committed/pushed by learner in 857de8f; PR #14 exists.
   Learner added its description; read-only verification confirmed the scope
   and evidence limits are present. Four local Markdown checkpoint files
   (CONTINUE, JOURNAL, README and PHASE-4) remain uncommitted. Learner stages,
   commits and pushes these in this PR, then checks the resulting head before
   merging. PDF revision 1.4/map remain the
   reviewed phase-boundary snapshot (67 PDF pages); do not rebuild per command.
5. CI run 48383227000 passed all three jobs on 857de8f; both Vercel previews
   and preview comments passed. Downloaded actual behaviour
   receipt: passed true, test/cleanup exit 0, demo false, all seven public
   input hashes match. Downloaded CI scan reports were re-evaluated: all three
   report/summary image IDs match and each has 0 HIGH/CRITICAL findings.
   These CI rebuilds are distinct from the frozen publication images/receipts.
   PR was OPEN/conflict-free/CLEAN at that head. Verify the next pushed head CI including
   quality/behaviour/image security gates and previews before learner merge.
   Cost check/remaining acceptance must be truthful. After actual merge/main
   sync, Phase 5 starts with VM/storage/network/cost brief before provisioning.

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
