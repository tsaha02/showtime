# Phase 3: automatic PR checks

Status, 9 December 2026: all four implementation acceptance milestones verified.
[PR #4](https://github.com/tsaha02/showtime/pull/4) is OPEN and ready, not merged,
on devops/phase-3-ci (created from merged Phase 2 main 392b536). Corrected
implementation e8883db passed all six checks. Final guide/docs need learner
commit/push, final-head checks and review before learner merge.

## Overall flow

```text
Proposed code -> PR #4 -> Code quality and build
                                    |
                       Auth booking and concurrency
                                    |
                         Runtime image security
                                    |
                       Required checks on protected main
                                    |
                         Learner review and merge
```

CI (Continuous Integration) means proposed changes get repeatable automatic
checks. A GitHub runner is a temporary computer that runs these checks. For
ShowTime: before changed booking code reaches main, check it builds, prove
seat A1 cannot be booked twice, and scan the packages shipped in the images.
Green means checks passed, not automatic deployment or proof of full security.

The workflow runs on PRs into main, pushes to main and manual dispatch. It
uses read-only contents permission, cancels obsolete runs for the same ref,
and uploads test/scan reports for seven days even when checks fail. Jobs run
in order; a failed job skips its dependent jobs. Node 24/npm 11.12.1 match the
Docker setup. checkout/setup-node/upload-artifact actions are pinned to commits.

## Four verified milestones

1. Quality/build: learner local lint 5/5, typecheck 5/5 and build 4/4 successful;
   GitHub quality also passed after the deliberate probe was removed.
2. Behaviour: actual isolated HTTP auth/booking tests, Redis holds and independent
   database transaction race assertions passed locally and on GitHub.
3. Security: three runtime images built/scanned; known HIGH/CRITICAL findings
   remediated, with dated local and GitHub reports at 0/0 for each image.
   Weekly npm/Actions/Docker Dependabot config is committed; activation awaits
   merge to main. No auto-merge.
4. Failure/fix proof: type error red -> green; broken disposable booking index
   red -> green; ready PR blocked by required checks while red. Main protection
   was independently verified, including enforcement for normal admin merges.

## Evidence

| Head | GitHub run | Observed result |
|---|---|---|
| 13655c3 | [48296002453](https://github.com/tsaha02/showtime/actions/runs/48296002453) | Intended TS2322 typecheck failure; behaviour/images skipped |
| 82f39a6 | [48296988821](https://github.com/tsaha02/showtime/actions/runs/48296988821) | Probe removed; all six checks passed |
| 114d16a | [48299550764](https://github.com/tsaha02/showtime/actions/runs/48299550764) | Quality passed; intended two-commit race assertion failed; images skipped |
| e8883db | [48304688293](https://github.com/tsaha02/showtime/actions/runs/48304688293) | Demo off; all six checks passed, mergeStateStatus CLEAN |

The constraint failure log explicitly shows the unique seat index removed
only from the disposable database, followed by committed/committed instead
of committed/rejected. Saved result: demo true, tests 1, cleanup 0, not
interrupted, seven input hashes matched. After the learner marked PR #4
ready, isDraft false and conflict-free MERGEABLE still had mergeStateStatus
BLOCKED. Thus blocking was not inferred merely from draft status.

The final e8883db behaviour artifact independently confirms demo false, test
exit 0, cleanup 0, not interrupted and seven public input hashes matching the
implementation. Its API/web/admin reports each show 0 HIGH/0 CRITICAL. Original
failed reports remain historical evidence. No additional live stack test is
needed merely for these documentation changes; GitHub checks on the final
pushed head still must be inspected before merge.

## Disposable behaviour tests

`npm run test:ci` runs devops/scripts/run-ci.cjs with explicit CI Compose file
and fixed showtime-ci project, disabling automatic dotenv loading. Postgres
and Redis use RAM-backed temporary data, an internal network and no published
ports. Public synthetic test settings are separate from ignored Phase 2
settings; no developer/cloud credential files are loaded.

Before migrations, guards verify the actual dedicated database/user/marker.
Each run creates unique fixtures, starts the compiled API privately and checks:

- Correct/wrong login, invalid cookies, customer/admin role boundaries.
- Legacy synthetic bcrypt 5 hash compatibility after the bcrypt 6 upgrade.
- Competing holds, release ownership, expiry and owner-only booking confirmation.
- One persisted booking, My Bookings ownership and forbidden cancellation.
- Mock payment failure writes no booking and permits a held-seat retry.
- Guest booking retry/lookup and rejection of the wrong email.
- Independent database transaction race: one commit, one rejection, loser rollback.

No real payment/email/provider key is used. The runner always attempts scoped
CI cleanup; test or cleanup failures propagate. It never runs root Compose or
resets Phase 2 volumes. Expected duplicate-key output is the losing transaction,
not proof of a broken suite when assertions and final result pass.

The default-off SHOWTIME_CI_BREAK_CONSTRAINT hook is restricted by the same
CI target guards. The temporary enabling setting was removed from the workflow
in e8883db. Fresh normal CI migrations recreate the normal index. No production
schema/migration or local persistent fixture was altered for this exercise.

## Image scans and remediation

`npm run scan:images` builds separate API/web/admin ci-scan runtime tags,
exports temporary image archives and scans them with pinned Trivy 0.77.0.
Scanner mounts contain only archive/report/cache; no Docker socket, source tree
or private settings. App/database containers are not started by this command.
Reports/image identities are saved under ignored devops/local/ci/image-scans/.
HIGH/CRITICAL including unfixed findings, end-of-life OS, scan errors and
incomplete results fail the gate. No blanket ignore or continue-on-error bypass.

First scan: API 81 HIGH/4 CRITICAL; web/admin each 13 HIGH/0 CRITICAL. These are
package/CVE entries, not a count of proven exploitable application bugs. Fixes:

- API builder/runtime both Node 24 Alpine 3.24 with OpenSSL 3 and OS upgrades;
  generated Prisma/native modules share the base. Behaviour tests passed after
  the change. Runtime stays non-root and removes npm/Yarn/Corepack; tooling
  keeps installers for migrations/tests.
- Frontend Alpine runtime packages updated during builds.
- bcrypt 6.0.0, compression 1.8.2, patched body-parser 1.20.9/proxy-addr 2.0.8/
  engine.io 6.6.13/adapter 2.5.9; API-scoped dependency inspection confirms
  engine/adapter paths use ws 8.23.1. Updated lockfile retained.
- Generated frontend Vite outputs/cache removed from Git tracking and ignored;
  source .ts config files remain. No unrelated application feature change.

Fresh local and GitHub runtime reports passed at 0 HIGH/0 CRITICAL. Results
are time-dependent known-package scans, not a full security audit; static
frontend bundles do not retain a complete npm inventory. Dependabot proposes
weekly reviewed updates once its config reaches main; it does not merge them.

## Verified main protection

Learner configured this in GitHub UI; assistant only inspected the result:

- PR required, 0 approving reviews for this solo lab.
- Required checks: Code quality and build; Auth booking and concurrency;
  Runtime image security. Each is bound to GitHub Actions.
- Strict/up-to-date branches and enforce_admins true.
- Force pushes, deletions and branch lock disabled.

Keep these settings. Do not repeat setup, weaken checks or merge the deliberate
failure. No merge attempt/bypass was needed to inspect actual red-state blocking.

## Final handoff

The offline map now has actual Phase 0–3 work, five clickable CI stages, green
and both failure scenarios, related files and a short manager summary. Future
Phase 4–13 remains roadmap. Animations run no commands or live infrastructure
checks. Phase 0/1 deferred lessons remain open independently.

Next: learner reviews/commits/pushes final guide/PDF/notes and updates existing
PR #4 description. Inspect all checks on that final head, then learner reviews
and merges using GitHub UI. Verify merge/main sync before a separate Phase 4
branch. Do not recreate PR, demos, Phase 2 data or cloud resources. Existing
Vercel/Render deployments stay until the verified cutover phase.

References used during implementation: [GitHub protection](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/managing-a-branch-protection-rule),
[checkout](https://github.com/actions/checkout), [setup-node](https://github.com/actions/setup-node),
[Trivy image scanning](https://trivy.dev/docs/latest/target/container_image/),
[Dependabot options](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference).
