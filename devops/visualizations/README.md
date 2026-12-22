# ShowTime interactive DevOps map

Open `showtime-devops-map.html` directly in a browser. It is a standalone,
offline document: no server, npm install, external fonts or live app access.

## What it shows

- Phases 0–4: actual setup/implementation, with evidence limits visible.
- Clickable connection diagrams, next/previous steps and finite animated play.
- Website load, health, unauthenticated API and historical seat-hold examples.
- Phase 2 gateway, migration/startup order, checked guest booking/live update
  and learner-confirmed restart persistence, with their evidence limits.
- Phase 3 quality → isolated behaviour → runtime image scans → protected main.
  Select the recorded green run, type-error failure or constraint failure;
  click five stages, inspect files, or play the explanation. PR #4 is merged;
  final PR/main CI evidence is recorded separately from new Phase 4 checks.
- Phase 4 connected build/scan/tag/push/pull flow, API/web/admin selector,
  clickable URL parts, project/location/IAM/service-account/VPC/cost basics,
  related files and actual safe identity evidence. PR #14 merged, final PR CI
  passed, local main synced. Initial billing view was empty; reporting
  follow-up and learning recap remain. Cloud application runtime is future work.
- Customer/admin variants, image/container/Compose comparison and file changes.
- Short manager-facing summaries and the remaining phase 5–13 roadmap.

The animation is an explanation, not a live infrastructure test. A local guest
mock booking and cross-session booked-seat update were directly observed;
login, Find Booking and restart persistence were confirmed by the learner.
No real payment or cloud app runtime deployment is implied. Phase 4 images
were actually stored remotely and pulled/identity-verified; that is separate
from running the application on a cloud computer. Acknowledgements do not establish mastery.
Only view preferences are stored in browser localStorage; no secrets/data.

## Update at phase completion

1. Read CONTINUE.md, README.md, tracker, latest journal and actual changed code.
2. Update only evidenced status. Separate prepared, reported, verified,
   simulated and planned work. Never include private identifiers or settings.
3. Extend `phases`, component explanations, actual connections, scenario
   steps, changed files and manager summary for the newly completed phase.
   A new completed phase needs its real diagram; changing a status badge alone
   is insufficient. Preserve earlier phases as historical snapshots.
4. Keep one recurring customer/seat-booking example and explain technical
   names in everyday spoken Bengali mixed with English before command
   syntax. Prefer familiar English terms such as Related files, check,
   change and connection over formal Bengali translations.
5. Test every affected interaction, boundaries, play/pause, keyboard use and
   reduced motion. Inspect desktop/mobile layouts and check no external
   requests or browser errors. Preserve offline usability and readable text.
6. Include the revised guide in that phase's branch/PR and note it in the
   handoff. Update on explicit learner feedback too, not per command.

The rejected `showtime-docker-flow.html` was removed at the learner's request.
Its older journal references are historical; do not recreate it.
