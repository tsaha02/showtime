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
- Target: 14 working days / 84 hours, with extra days when needed. No fixed
  start/end date has been selected. Follow the schedule in `README.md`.
- Implementation status: all phases 0–13 are **Not started**.
- Last completed work: documentation review and plan improvements,
  committed as `1697a7f` on `devops/update-learning-plan`; the follow-up
  schedule and handoff are recorded in this documentation update.
- Runtime/cloud verification: none performed in these planning sessions.
  GCP account, billing, project, installed tool versions, and running
  resources still need verification. Do not assume setup is complete.
- Known implementation blockers: none established; tool/account readiness
  is unverified.

## Exact next action: Phase 0, Day 1

1. Read the Phase 0 goals and explain the day's sequence.
2. Inspect the current branch and working tree. Resolve or preserve any
   unfinished documentation work before creating the Phase 0 branch.
3. Ask the learner to run a read-only tool inventory: `git --version`,
   `node --version`, `npm --version`, `docker --version`, `docker info`,
   `kubectl version --client`, `gcloud version`, `helm version --short`,
   `terraform version`, and `gh --version`. Explain each command first.
   Missing tools are findings to address, not failed learning progress.
   Do not request authentication tokens or print environment secrets.
4. Use the results to choose installation/configuration steps. Then cover
   Linux/networking foundations and establish GCP project, budget alerts,
   cost estimate, and cleanup plan. Follow the phase's completion checks.
5. Record actual outcomes, remaining work, and the next small action in
   `JOURNAL.md` and update this checkpoint.

## Handoff checklist for every future session

Update this checkpoint with the active phase/day, branch and latest
relevant commit/PR, files prepared, commands actually executed, validation
results, blockers, resources still running and cleanup needed, and the
exact next command or decision. Keep detailed command/error history in
`JOURNAL.md`; keep this file short enough to read at session start.

If files and notes disagree, verify before changing status or repeating a
mutation. Never infer successful cloud deployment from YAML files alone.
