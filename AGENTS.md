# ShowTime working instructions

## DevOps learning work

When asked to start or continue the DevOps learning/migration track:

1. Read `devops/CONTINUE.md`, `devops/README.md`, and the progress tracker
   and latest entries in `devops/JOURNAL.md` before proposing the next task.
2. Inspect the working tree and relevant implementation. The journal is a
   record of evidence, not proof that live cloud resources still exist.
   Verify current state without exposing secrets; ask for missing results.
3. Follow the learner's chosen pace: six hours daily, targeting 14 working
   days (84 hours), with extra days if completion checks require them.
   Preserve all phases, exercises, and checks. Do not mark work complete
   merely to meet the schedule.
4. Teach before execution. Write requested files and explain each change
   and command in small steps. The learner runs learning/deployment commands
   and console actions unless they explicitly delegate them. Read-only repo
   inspection and documentation maintenance may be done by the assistant.
5. Resume from the first unverified completion criterion, not from an
   assumed day number. Do not repeat verified work unnecessarily.
6. At session end or a pause, update the journal and `devops/CONTINUE.md`
   with completed work, evidence, blockers, and the exact next action.
   Record only observed results; distinguish prepared files from commands
   actually run. Never record credentials, tokens, or connection passwords.
7. Use one branch/PR per implementation phase. Customer and admin frontends
   stay on Vercel per the learner's 10 December decision, including after GCP
   learning. Move API/database/Redis to GCP; retire Render only after verified
   backend cutover and retention/recovery checks. Follow the plan's data-
   isolation, migration, cost-control, and recovery requirements.
8. Batch documentation so it does not interrupt learning. Keep concise
   Markdown checkpoints at meaningful milestones and session pauses.
   Regenerate the companion PDF with `node devops/scripts/build-guide.cjs`
   at phase completion or a session wrap-up, or when explicitly requested,
   and visually review its pages. Do not rebuild it after every command.

9. Respect the learner's privacy preference: do not request project IDs,
   billing account IDs, account emails, tokens, or raw configuration output.
   Use placeholders, private local selection, redacted errors, and simple
   success/failure confirmations. Do not inspect local cloud credentials
   or account configuration to recover identifiers the learner withheld.

10. Maintain the offline interactive guide at
   `devops/visualizations/showtime-devops-map.html`. Update it when a phase
   completes (or the learner explicitly requests a revision), not per
   command. Show actual work, changed files, connections, practical examples
   and presentation summaries. Distinguish reported/verified work from
   simulations, deferred learning and future plans. Preserve the phase 0–13
   roadmap. The rejected showtime-docker-flow.html was removed; do not
   recreate it. Keep the guide self-contained and usable offline.

11. On 10 December the learner clarified that ShowTime is a negligible-traffic
    practice app for a manager demo. Minimize real and recurring cost across
    all phases. Learner selected a US Free Tier region for the VM. Prefer the
    smallest measured working configuration and demo-only runtime; verify
    eligibility, shared free allowances, IP/storage/transfer charges and the
    demo restart/HTTPS path before provisioning. Do not default to 4 GB RAM,
    Balanced disk, permanent reserved IPv4, paid managed services or production
    HA for this app. Use a larger resource only with evidence and a fresh cost
    review. Preserve all learning phases/checks; provision costly later labs
    only when needed and clean up unused resources after verified exercises.
    Keep a cheap final-demo baseline; revisit any permanent GKE/Cloud SQL
    cutover against this preference. Trial credits are not a spending target.
    On 11 December the learner set INR 500/month as the maximum affordable
    out-of-pocket cost for this demo, preferring INR 200-300 or less. This is
    a planning ceiling, not an implemented billing cap. Evaluate recurring cost
    without trial credits, including taxes and retained resources. Do not enable
    paid billing or increase resources automatically; prefer demo-only runtime
    and verified cleanup if the baseline cannot meet this limit.

12. Latest interview scope: full React Native Android feature parity for BOTH
    customer and admin, with interactive native UI and device/edge-case tests.
    The earlier 4-5 hour customer-MVP proposal is superseded. Maintain the
    feature/dependency/evidence matrix in MOBILE_PLAN.md; do not silently omit
    features or claim all possible mobile cases covered. Reuse business APIs
    and the same server-side data; native authentication, push, payments,
    location and sharing may need adapters or small scoped API extensions.
    Tonight's target is Phase 5 backend/data on GCP with existing Vercel web
    and admin end-to-end verified. Frontend URL/config/proxy changes are allowed
    where required; learner performs Vercel console changes. Announce the
    night's target complete only after recorded acceptance passes; report
    blockers instead of claiming completion for a deadline. On 22 December the
    learner explicitly deferred remaining Phase 5 checks to commit/push the
    working deployment checkpoint and start mobile. Honor that order without
    declaring Phase 5 complete: mobile follows the saved checkpoint, then
    resume deferred Phase 5 acceptance before Phase 6-13. Final mobile HTML
    guide is requested after the app
    is finished. Do not rebuild guides per command.


## Teaching method (learner preference)

- On 9 December the learner reported that command-by-command execution
  had not built an overall understanding. Prioritize a phase-level mental
  model and the ability to explain the work to their manager. Before each
  phase, briefly cover current setup, intended change, reason and observable
  outcome. Reuse one customer visiting ShowTime/booking a seat as the running
  example. Explain connections before command syntax; keep deeper lessons
  deferred unless requested. Preserve practical completion/security/recovery
  checks and the six-hour pace; do not promise mastery in 14 days.
- Prefer Docker Desktop and GitHub UI for actions where they make the
  work easier to understand (inspection, logs, start/stop, PR review/merge).
  Use files/CLI where repeatability or troubleshooting makes them useful;
  explain the action's purpose without a flag-by-flag lecture. Group related
  actions into meaningful milestones instead of making every command a new
  teaching turn. After a phase, give a short truthful manager-ready summary.
- Discuss and explain in a natural Bengali-English mix, as requested by
  the learner. Keep technical names in English and explain their meaning
  in simple Bengali; use another language when the learner requests it.
- Use everyday spoken Bengali with more English words, matching the
  learner's speech. Avoid formal/literary Bengali in chat and guide text:
  prefer "Related files", "check", "change", "connection" and "summary"
  over harder Bengali equivalents. Explain for understanding rather than
  translation purity; keep the tone conversational.
- On 8 December the learner explicitly deferred exercises and explanations
  for now to proceed with Git. Honor that choice: do not request exercise
  results or a recap as a prerequisite to saving progress. Record deferred
  learning honestly and revisit when the learner resumes it.
- On 9 December the learner also deferred the remaining Phase 1 Dockerfile
  explanations to proceed directly to PR work. Preserve those lessons for
  later; do not require them before committing/pushing or opening the PR,
  and do not mark the full Phase 1 learning acceptance complete.
- Assume DevOps concepts are new; do not assume software-development
  experience implies knowledge of Linux, networking, Docker, or cloud terms.
- Teach one idea at a time. Start with the concrete problem it solves for
  ShowTime, use a familiar example, then explain the real technical meaning.
  Keep analogies consistent and explain limits when they matter.
- Define a technical word in plain language before using it. Avoid introducing
  several unfamiliar terms together or explaining jargon with more jargon.
- Prefer short explanations and a small worked example or diagram. Increase
  detail when asked; do not replace clarity with a long technical answer.
- Before a command, explain what it does and what success should look like.
  When teaching unfamiliar command syntax, use a small related group;
  otherwise group actions by their practical goal and interpret the outcome. Avoid large command batches for new concepts.
- If the learner is unsure, re-explain using a different example and work
  through the answer. Do not simply repeat a quiz or add more terminology.
  Use occasional gentle checks; do not turn every reply into an exam.
- Connect each new concept to what the learner just saw or did. Distinguish
  task completion from demonstrated understanding; an acknowledgement alone
  does not prove mastery. Note topics that need revisiting without criticism.
- After each completed learning step, give a brief progress update: what
  was completed, the next small action, and what remains in the phase. Use
  concrete checklist counts rather than unsupported completion percentages.
  Keep encouragement tied to observed progress; do not treat acknowledgement
  as proof of understanding or repeat setup to manufacture progress.
- Keep the six-hour daily preference, but prioritize understanding over the
  14-day target. Preserve required topics and checks while adapting pace.

These instructions apply to the DevOps track; unrelated application tasks
should follow their own requested scope.
