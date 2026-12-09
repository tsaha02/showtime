# Phase 3: automatic PR checks

Status, 9 December 2026: workflow and isolated behaviour tests prepared on
devops/phase-3-ci. Learner reported local lint/typecheck/build successful;
the full disposable behaviour suite passed in the learner's supplied log.
Initial image scans failed; fresh local remediation/regression/image checks
now pass. Draft PR #4's first run failed on the intended TS2322 probe.
Probe removal pushed as 82f39a6; corrected run 48296988821 passed all three
CI jobs and three Vercel/preview checks. Main protection/constraint demo next.
Main protection is verified active. Constraint demo 114d16a failed on the
intended two-commit assertion in run 48299550764. Ready-state merge blocking
is now verified; temporary workflow flag removed locally, corrected green pending.
PR #3 is merged;
main was synced at 392b536 before creating this branch.
[Phase 3 draft PR #4](https://github.com/tsaha02/showtime/pull/4) is open.

## The change in one picture

```text
Developer changes code -> Pull request -> GitHub checks -> Result
                                            |
                          install -> lint -> typecheck -> build

Next: build and scan API/web/admin runtime images
Final milestone: prove failing checks, fix them, require checks on main
```

CI means GitHub automatically checks a proposed code change. The quality
job uses a temporary GitHub computer to install the locked dependencies,
generate Prisma's client code, check existing code rules/types and build the
shared package plus API/customer/admin apps. It does not need a database,
private local settings or cloud credentials, and does not deploy anything.

The workflow runs for PRs into main and pushes to main. It will not run merely
because its file exists locally. The code-check name is Code quality and build.
Until branch protection is actually configured and verified, a red check is
feedback; it is not proof GitHub blocks merging.

## Four milestones

1. Code checks/build: local lint 5/5, typecheck 5/5 and build 4/4 successful
   (learner-supplied summaries). GitHub run pending.
2. Auth/booking/race tests: local runtime passed; supplied log reviewed.
   Separate disposable Postgres/Redis, limited DB role and database marker,
   no published ports/private env files, internal network blocks external calls.
   Guard rejects developer/deployed targets before clients/migrations start.
   race-test.ts now asserts real hold-service outcomes and a DB transaction
   race, and scopes fixture cleanup to this run's UUIDs.
3. Build/scan all three images and add Dependabot: fresh local scan passed,
   API/web/admin each 0 HIGH/0 CRITICAL after remediation. Dependabot prepared.
4. Demonstrate red -> green for a type error and a broken booking constraint;
   configure/verify required checks on main: not performed.

## Verified local behaviour tests

The completed npm run test:ci command builds
the API tooling image and starts only the fixed showtime-ci Compose project.
Postgres/Redis store test data in memory-backed temporary storage. The runner
disables automatic dotenv loading, checks the dedicated DB identity before
migrations, creates unique fixtures, starts a private API and runs assertions:

- Login, wrong password, invalid cookie, customer/admin role boundaries.
- Two competing customer holds, only owner can confirm, one persisted booking.
- My Bookings ownership and rejection of another customer's cancellation.
- Failed mock payment writes no booking and preserves the hold for retry.
- Guest retry/booking, lookup by correct email, rejection of wrong email.
- Actual Redis hold-service race/release ownership/expiry and independent
  concurrent DB transactions: one commits, one is rejected, loser rolls back.

No real payment/email/provider keys are used. The runner removes only the
disposable showtime-ci project after the result; it never runs root Compose
or touches the Phase 2 named volumes. A nonzero test/cleanup result stays
nonzero. On success expect PASS lines and a zero exit result. Do not infer
passing tests merely from prepared files or successful image builds.

GitHub's Auth booking and concurrency job runs this same runner after the
quality job. It has not executed yet. Assistant checks so far are syntax,
YAML/target review and an isolated guard test (no DB access), not the actual
container suite. The learner then supplied the complete output: 12 migrations
applied, all six PASS lines, tests container exit 0 and four cleanup removals.
The duplicate BookingSeat key error is the expected losing transaction;
PostgreSQL shutdown messages and Aborting on container exit follow the
intentional one-off test exit. No test failure is inferred from those lines.
No repeat suite run is needed without new test/app changes or a failure.

## Runtime image scans and current remediation

npm run scan:images builds the pinned Trivy
scanner and fresh API/web/admin runtime images, exports one temporary image
archive at a time, scans it and removes that archive. App/DB containers are
not started; Phase 2 tags/data are not targets. The scanner has only archive,
report and scanner-cache mounts; no Docker socket, source tree or private env.

The rule is HIGH/CRITICAL vulnerabilities fail, including unfixed findings;
end-of-life OS or incomplete/failed scans also fail. No ignore list or
continue-on-error bypass is configured. A red result requires report review
and a fix or an explicit reviewed decision; it is not automatically a script
bug. Reports include image IDs and timestamps under ignored
devops/local/ci/image-scans/<run-id>/. All three must pass for the command
to return zero. This detects known runtime-package issues, not full app
security; frontend bundles do not retain the full npm package inventory.

The Runtime image security GitHub job runs the same script after behaviour
tests and retains reports for seven days even on failure. Trivy 0.77.0 is
pinned by its verified multi-platform digest in devops/scanner/Dockerfile.
Dependabot config prepares weekly npm, GitHub Actions and Docker updates,
including the scanner Dockerfile. It creates reviewable PRs after config
reaches main; no automatic merge is enabled. No GitHub run or scan pass yet.

The first saved run (9 December, 10:13–10:24 UTC) completed all three images
but failed the policy: API 81 HIGH/4 CRITICAL; each frontend 13 HIGH. Counts
are package/CVE entries, not distinct remotely exploitable app bugs. Report
paths show Debian OS packages, application dependencies and npm's bundled
installer dependencies. Some Debian findings lack stable-release fixes or
affect optional components; no blanket waiver was added.

Prepared changes:

- API Node 24 Alpine 3.24 with OpenSSL 3 and OS upgrades; Prisma client/native
  modules are generated/built in that same base. Existing Prisma 5 supports
  Alpine ARM engines; actual app/native compatibility still needs rechecking.
- Remove npm/Yarn/Corepack only from runtime; tooling still supports jobs.
- Upgrade frontend Alpine runtime packages during build.
- bcrypt ^6.0.0 removes the old node-pre-gyp/tar dependency chain; compression
  ^1.8.2 and root transitive overrides select patched body-parser ^1.20.9,
  proxy-addr ^2.0.8, engine.io ^6.6.13 and ws ^8.23.0. The direct ws override
  covers the separate socket.io-adapter dependency too, within the same major.
- Add a public synthetic bcrypt 5.1.1 hash fixture and comparison assertions
  to verify the new version reads legacy hashes without password resets.
  No real account hashes, settings or database records were read.

The learner completed npm run check:ci after the dependency updates.

Initial install updated bcrypt to 6.0.0/compression to 1.8.2 and matched their
manifest/lock entries. Read-only lock/npm ls inspection still showed the four
nested packages at old versions; the original parent-specific overrides did
not refresh that existing tree. Root overrides were simplified to package
names and the command above explicitly refreshes them. Verify the resulting
lock; do not assume the update or earlier install made scans green.
That targeted run resolved body-parser 1.20.9/proxy-addr 2.0.8/engine.io 6.6.13;
engine.io uses ws 8.23.1. A subsequent parent update resolved adapter 2.5.9,
and read-only API-scoped npm ls now verifies its ws is also 8.23.1. All
targeted API dependency paths are patched; do not repeat the installation.
A ws
entry elsewhere in the monorepo lock is not by itself proof it ships in the
API; the fresh runtime scan is still required. The current check:ci helper
groups lint/typecheck/build, disposable behaviour tests and image scans in
that order, stopping at the first nonzero result. This repeat is required
because the Linux base and native/runtime dependencies changed.
Behaviour run/cleanup outcome now saves a summary under ignored
devops/local/ci/behaviour-runs/<run-id>/ with input file hashes; no passwords,
connection settings or API responses. CI retains it seven days. This makes
the learner's result reviewable even after test containers are removed.
Fresh saved behaviour run 2026-12-09T10-45-19-107Z-a0bb0f72 has test/cleanup
exit 0 and all seven input hashes matched when inspected. Fresh scan run
2026-12-09T10-49-46-056Z-487b41b6 reports every image passed, 0 HIGH/0 CRITICAL.
Quality checks are learner-reported from the grouped command; saved behaviour/
scan results were independently read. No live deployment/credential rotation.
Original failed reports are preserved; zero findings is this dated scan scope.

## Current next action: draft PR and real CI failure proof

The local green baseline is established. PR #4 run 48296002453 independently
shows Check TypeScript types failed on ci-typecheck-probe.ts line 3, TS2322.
Behaviour/image jobs skipped as configured, not failed functional tests.
The temporary probe was removed and pushed as 82f39a6; corrected CI run
48296988821 passed quality, behaviour and image security. Behaviour artifact
confirms exit 0/cleanup 0, demonstration flag false and all seven inputs match.
Type-error red -> corrected green is now verified on GitHub, not only locally.

1. Generated-file tracking cleanup is committed; local copies and tracked
   .ts source configs stay. Do not repeat the cleanup command.
2. Staging/review/commit/push completed at 13655c3; remote branch verified.
   Draft PR #4 is now open and first failure observed. Do not recreate it.
3. Correction commit/push/full CI pass is complete. Keep this single PR and
   move to main protection setup below; do not repeat the successful run.
4. Main protection and negative run are verified. Workflow flag was pushed
   in 114d16a. The guarded helper removed the disposable unique index, then
   the assertion saw committed/committed instead of committed/rejected and
   failed. Artifact: demo true, test exit 1/cleanup 0, all seven inputs match.
   Quality passed, images skipped. No production schema/migration/data changes.
   PR now has isDraft false, conflict-free MERGEABLE, mergeStateStatus BLOCKED
   under strict/admin-enforced required checks. Ready-state blocking proof
   is complete. Temporary workflow env/comment removed locally; learner
   commits/pushes the correction next. Corrected CI has not run yet.
5. With protection/blocking and corrected green verified, finish the guide/
   PDF/PR notes and wait for the final head's checks before learner merge.
   Repo metadata initially showed public/ADMIN, no rulesets and main unprotected;
   the learner's classic protection is now verified. No setting changed by assistant.

The constraint demo is default-off in devops/compose/ci.yml. Behaviour summaries
record whether it was enabled. Only static guard/order/syntax checks have run
for these newly prepared demo hooks; the green baseline predates them. Actual
type-error red/green, constraint red proof and ready-state merge blocking are
complete. Constraint correction is prepared; corrected CI green still needed.

### Main protection setup (learner uses GitHub UI)

After all three check contexts are registered, open repository Settings ->
Branches -> Add classic branch protection rule. Branch name pattern: main.
Select Require a pull request before merging. Leave Require approvals off
for this solo learning repository; CI is the enforced gate in this lesson.
Select Require status checks to pass before merging and Require branches
to be up to date before merging. Add these exact GitHub Actions checks:

- Code quality and build
- Auth booking and concurrency
- Runtime image security

Select Do not allow bypassing the above settings so normal admin merges
follow the same gate. Leave Lock branch, Allow force pushes and Allow deletions
off. Click Create/save. Assistant then reads the resulting protection object
to verify actual settings, rather than treating the UI instructions as proof.
Do not change settings or merge on the learner's behalf without delegation.

Saved rule independently verified: strict status checks for all three named
jobs, each bound to GitHub Actions; enforce_admins true; PR review setting
present with approval count 0; force push, deletion and branch lock disabled.
This confirms configuration, not yet the deliberate red-state merge-block proof.

Keep PR #4 draft during setup. After the constraint demo actually fails, mark
it ready while red and inspect merge-blocking status under the active rule.
Then remove the demonstration setting, reach green, update final guide/docs
and wait for that final head's checks before learner merge. This proves the
required gate instead of relying only on draft status to prevent merging.
Ready-state verification completed: PR #4 isDraft false at 114d16a,
mergeable MERGEABLE but mergeStateStatus BLOCKED while behaviour is failed.
All three required contexts, strict mode and admin enforcement remain active.
No merge attempt or bypass was needed to inspect the blocked state.
The settings follow [GitHub branch protection documentation](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/managing-a-branch-protection-rule).

Keep deferred Phase 0/1 lessons open, Phase 2 fixture intact and Vercel/Render
running. The interactive map remains the completed Phase 0–2 overview until
the Phase 3 boundary. PDF regeneration is batched, not per command.

Action inputs were checked against the official documentation:
[checkout](https://github.com/actions/checkout) and
[setup-node](https://github.com/actions/setup-node). Both references are pinned
to resolved v6 commits. Node 24/npm 11.12.1 match the current Docker setup.
Scanner usage and update configuration follow
[Trivy image docs](https://trivy.dev/docs/latest/target/container_image/) and
[Dependabot options](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference).
