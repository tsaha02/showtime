# Continue the ShowTime DevOps learning track

This file is the handoff for a new chat or interrupted session. Keep it
in the repository so the learning history does not depend on chat history.

## Paste this into a new chat

> Continue my ShowTime DevOps learning track. Read AGENTS.md,
> devops/CONTINUE.md, devops/README.md, and the latest devops/JOURNAL.md
> entries. Check the repository state, summarize the verified checkpoint,
> and guide me through the next unfinished step. I am working six hours
> daily toward a 14-working-day target. Do not skip learning or checks.
> Explain files and commands; I run the learning/deployment commands.

Open this repository in the new session, or provide these files and the
relevant project files if the repository is unavailable there. Keep a
backup or push commits to your own remote when ready; a local commit alone
is not a remote backup. Never include `.env` files or secret values.

## Current checkpoint

- Last updated: 4 December 2026 (Asia/Kolkata).
- Objective: learn DevOps by migrating ShowTime from Vercel/Render to GCP.
- Agreed pace: six focused hours daily, preferably two three-hour blocks.
- Target: 14 working days / 84 hours, with extra days when needed.
  Day 1 started on 4 December 2026. Follow the schedule in `README.md`.
- Implementation status: Phase 0 **In progress**; phases 1–13 Not started.
- Current branch: `devops/phase-0-setup`, created by the learner from
  `devops/update-learning-plan`. HEAD before the first Phase 0 commit is
  `9bb3fb7`; earlier plan commit `1697a7f` is also inherited.
- Learner verified repository `tsaha02/showtime`, default branch `main`.
  Phase 0 commit, remote push and draft PR are not yet verified.
- Verified by learner terminal output: Git 2.54.0, Node 24.15.0,
  npm 11.12.1, Docker CLI 29.4.1, kubectl 1.34.1 / Kustomize 5.7.1,
  Terraform 1.16.3 (darwin_arm64).
- Docker engine now responds: learner repeated the server-version check
  and received `29.4.1`. Initial missing-socket issue is resolved; the
  exact startup action was not reported. `docker run --rm hello-world`
  now passed: image downloaded for arm64v8 and Hello from Docker printed.
- Missing-tool checks now pass: Google Cloud SDK 594.0.1 (core
  2026.11.21), Helm v4.3.2+g8346aaa, and gh 2.106.1. Homebrew 7.0.13
  is verified. Exact installation commands were not reported.
- GitHub authentication now verified by learner: active account `tsaha02`,
  credentials in keyring, Git protocol HTTPS. No token values recorded.
- Four documentation files have uncommitted progress updates:
  `devops/CONTINUE.md`, `devops/JOURNAL.md`, `devops/README.md`, and
  `devops/ShowTime-DevOps-Learning-Plan.pdf`. Preserve and review them
  before staging. They record today's learning progress.
- Terraform printed an update notice; no upgrade has been performed.
- GCP account, billing, project, costs, and running cloud resources remain
  unverified. No cloud resources were created in these sessions.

## Exact next action: Phase 0, Day 1

1. All requested tool version checks and Docker engine check passed.
   Do not reinstall or repeat the inventory.
2. Docker container execution passed. No need to repeat hello-world.
3. Branch creation and repository identity are verified. Next: learner
   stages the four progress files explicitly, reviews `git diff --cached
   --stat`, and commits with message `docs: record Phase 0 setup progress`.
   Then `git push -u origin devops/phase-0-setup` and open a draft PR to
   `main` in `tsaha02/showtime`. These actions are proposed, not verified.
   The PR includes the two inherited planning commits as well as the new
   Phase 0 progress commit. Keep it draft until Phase 0 checks are complete.
   Record the actual commit and PR URL when supplied; never assume a
   successful push or PR from the local branch alone.
4. Guide the branch/PR workflow, Linux/networking foundations, GCP project,
   budget alerts, cost estimate, and cleanup plan. Follow Phase 0 checks.
5. Record actual outcomes and update this checkpoint.

## Handoff checklist for every future session

Update this checkpoint with the active phase/day, branch and latest
relevant commit/PR, files prepared, commands actually executed, validation
results, blockers, resources still running and cleanup needed, and the
exact next command or decision. Keep detailed command/error history in
`JOURNAL.md`; keep this file short enough to read at session start.

If files and notes disagree, verify before changing status or repeating a
mutation. Never infer successful cloud deployment from YAML files alone.
