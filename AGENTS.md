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
7. Use one branch/PR per implementation phase. Keep Vercel/Render running
   until the verified cutover. Follow the plan's data-isolation, migration,
   cost-control, and recovery requirements.
8. If the plan or journal changes, regenerate the companion PDF with
   `node devops/scripts/build-guide.cjs` and visually review its pages.

These instructions apply to the DevOps track; unrelated application tasks
should follow their own requested scope.
