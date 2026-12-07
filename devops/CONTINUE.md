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

- Last updated: 8 December 2026 (Asia/Kolkata).
- Objective: learn DevOps by migrating ShowTime from Vercel/Render to GCP.
- Agreed pace: six focused hours daily, preferably two three-hour blocks.
- Progress updates requested on 6 December: after each completed step,
  state what was finished, the next small action and remaining phase work.
  All five setup checklist items are complete; initial cost estimate and
  cleanup plan are recorded. Learner explicitly deferred further exercises,
  explanations and recap for now on 8 December. Current work is Git only;
  do not ask for those learning results before saving progress. Record them
  as deferred, not completed. Phase 0 remains In progress.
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
- Implementation status: Phase 0 **In progress**; phases 1–13 Not started.
- Current branch: `devops/phase-0-setup`, created by the learner from
  `devops/update-learning-plan`. Latest verified commit: `1b53614`
  (`docs: record Phase 0 setup progress`); local upstream reference matches.
- Repository: `tsaha02/showtime`, default branch `main`.
- PR [#1](https://github.com/tsaha02/showtime/pull/1) verified through GitHub
  CLI: OPEN, draft, head `devops/phase-0-setup`, base `main`. Keep it draft
  until Phase 0 completion checks pass. Do not recreate the PR.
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
- Working tree was clean after the learner's commit/push. This checkpoint,
  journal and PDF update are new local edits; commit/push them with later
  Phase 0 progress rather than claiming they are already on GitHub.
- Terraform printed an update notice; no upgrade has been performed.
- Learner reports GCP account setup and approximately 27,000 credits.
  INR is inferred; exact currency and balance remain hidden/unconfirmed.
- Learner screenshot confirms active free-of-charge trial expiring
  5 March 2027. Selected project in that screenshot: My First Project.
- Learner confirms the dedicated project was created under the intended
  organization and billing is linked. IDs are intentionally private.
- Privacy preference: do not ask for project/billing identifiers or account
  emails, and do not inspect local credentials/configuration to obtain
  them. Guide private local selection and accept success/failure reports.
- Budget creation confirmed by learner after guidance: alerts-only budget
  named `showtime-learning-budget`; monthly target INR 10,000; actual-spend
  thresholds 25/50/75/100 percent; billing admins/users email enabled.
  Screenshots confirmed INR, monthly scope, one selected project, all
  services, and checked billing email notifications before saving. Correct
  project selection and exclusion of promotional credits were instructed
  but not independently inspected; do not claim they were API-verified.
- Learner supplied configuration output: active configuration `default`,
  region `asia-south1`, zone `asia-south1-a`, usage reporting disabled.
  They subsequently identified that the original selected project was
  wrong. The assistant proposed `gcloud config set project` with a private
  local project ID and `gcloud config get-value project` for verification;
  the learner then confirmed Done. Correct project selection is now
  learner-confirmed; identifiers remain private. Do not repeat init.
  No live project API permission test/resource inventory was performed.
- Cloud costs/resources are not independently inspected; the assistant
  has provisioned no cloud resources. Do not repeat signup/project creation.

## Exact next action: Phase 0 finishing work

1. Five setup checklist items are complete. Do not repeat installations,
   account/project setup, budget wizard, GitHub PR creation or gcloud init.
2. Initial cost estimate is consolidated in devops/README.md and journal
   entry dated 8 December. Calculator gross 122.78, separate GKE scenario
   base 44.96 after eligible management credit and excluding temporary VM.
   Working budget about USD 60/month includes 15.00 of explicit allowances
   and contingency. It is a learning estimate, not a production quote or
   cap; actual runtime, public/private nodes/NAT, transfer, paid services,
   workload fit and account credit availability require recheck before use.
3. Cost estimate is recorded; do not reopen calculator forms. Learner
   confirms no real cloud VMs, SQL instances or clusters were created.
   Nothing from calculator needs deleting. Do not inspect credentials or
   ask for private IDs. Keep project, billing alerts, organization and CLI.
4. Cleanup checklist is now prepared in Phase 0 of devops/README.md and
   logged on 8 December. Explain the simple essentials: cloud services
   keep running after laptop closes, retained disks/IPs/LBs can still cost
   money, preserve needed data/state and Vercel/Render. No deletion or
   actual cloud inventory was performed. Cleanup PLAN criterion is met;
   do not treat it as proof that the account has no resources or charges.
5. Foundation review and local practice are prepared in README.md. Learner
   explicitly DEFERRED further exercises, explanations and request-flow
   recap for now. No new exercise outcomes were supplied. Do not request
   them now, run exercises for the learner or claim completion. Current
   next action is Git only: learner reviews/stages the six changed files,
   commits updated Phase 0 notes and pushes the existing branch to PR #1.
   Saving progress does not require the deferred results. Keep the phase
   In progress and PR draft. Read-only GitHub inspection on 8 December
   reconfirmed OPEN/draft, correct branches and three successful Vercel
   checks for the old pushed revision, not these uncommitted notes.
   No new commit/push/ready/merge was performed. Verify learner Git results
   and guide PR review without restarting the deferred lesson or merging
   automatically. Resume teaching when the learner returns to it.
6. Disk-type lesson explicitly added to Phase 5 before real VM creation.
   Simpler teaching and progress updates remain required; honor requests
   for all form settings in one list. Detailed prior calculator issues,
   rates and source links are preserved in the master plan/journal.

## Handoff checklist for every future session

Update this checkpoint with the active phase/day, branch and latest
relevant commit/PR, files prepared, commands actually executed, validation
results, blockers, resources still running and cleanup needed, and the
exact next command or decision. Keep detailed command/error history in
`JOURNAL.md`; keep this file short enough to read at session start.

If files and notes disagree, verify before changing status or repeating a
mutation. Never infer successful cloud deployment from YAML files alone.
