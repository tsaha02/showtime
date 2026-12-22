# ShowTime → GCP: DevOps Learning Plan

This is the master plan for moving ShowTime's backend/data from Render to
Google Cloud (GCP), while customer and admin frontends stay on Vercel per
the learner's 10 December decision. Each step teaches one DevOps concept
and applies it to this real project.

Revision 1.5 — 10 December 2026. The Markdown plan is the source of truth;
[the PDF guide](ShowTime-DevOps-Learning-Plan.pdf) is generated from it.
All phases are planned until completion evidence is recorded in the journal.

**Interactive overview:** open
[the offline DevOps map](visualizations/showtime-devops-map.html) in a browser.
It connects Phase 0–4 work to concrete examples, explains image/container/
Compose, lists changed files and provides short manager-ready summaries.
Phase 2 includes the actual gateway/startup flow and checked guest booking.
Phase 3 adds actual CI stages, failure/fix examples and the verified merge gate.
Phase 4 adds verified image scans/publication/pulls, clickable address parts
and cloud basics. Phases 5–13 remain a planned roadmap.
Update this map at phase completion, not after individual commands.
Use an overall phase brief and GUI actions where helpful; defer command
internals unless needed. Keep concise Markdown notes during work and batch
PDF regeneration at phase completion/session wrap-up. The PDF may lag the
latest small checkpoint until that boundary.

- **This file** is the plan: what we'll do, in order, and why.
- **[JOURNAL.md](JOURNAL.md)** is your record: what you actually did,
  the commands you ran, what broke, and how you fixed it. Write in it
  after every working session. It becomes your proof of work for your
  boss and for interviews.

**Continuing in a new chat:** read [CONTINUE.md](CONTINUE.md) for the
current checkpoint and a ready-to-paste restart prompt. Repository
instructions live in [AGENTS.md](../AGENTS.md).

Decisions already made:

**Cost priority, 10 December:** learner clarified that this is a negligible-
traffic practice app for a boss demo. Minimize ongoing cost; no production-
size or always-on paid topology by default. Learner chose a US Free Tier VM
candidate; [Phase 5 plan](PHASE-5.md) now uses e2-micro/1 GB/30 GB Standard
subject to capacity/eligibility checks, demo-hour public IP and idle shutdown.
Preserve all learning phases; time-bound paid later labs and revisit the
final hosting topology against this priority. Historical calculator figures
below are not current resource approvals or a spending target.

**Budget clarification, 11 December:** maximum affordable recurring demo cost
is INR 500/month out of pocket, ideally INR 200-300 or less, including taxes
and retained resources. Assess the baseline without temporary trial credits.
This is a planning limit, not an enforced cap; continued paid hosting is not
automatic when the trial ends. Prefer on-demand demos or verified cleanup
if a measured configuration cannot meet this budget.

| Topic | Decision |
|---|---|
| GCP account | Plan around the advertised **$300 / 90-day free trial**, subject to account eligibility and current terms; confirm before provisioning |
| Domain | No paid domain. Use free **nip.io** hostnames (e.g. `showtime.34.12.56.78.nip.io`), which still get real HTTPS |
| Working style | The assistant writes the files and explains every line. **You run** the commands and click through the console |
| Frontend hosting | Customer + admin remain on Vercel, including after GCP learning; change API/socket URLs or proxy/config only as needed |
| Old backend | Retain Render until verified GCP backend replacement and retention/recovery review; no automatic Vercel teardown |
| Environments | Separate staging/production namespaces, database users/databases, Redis instances, and secrets |
| Availability | Zonal GKE and Spot nodes are a cost-conscious learning setup; interruption and recovery are part of the exercises |

---

## 1. Where we are today

```
 Browser ──► Vercel (apps/web, apps/admin: static React builds)
    │
    └──────► Render web service (apps/api: Express + Socket.io)
                 ├── Render Postgres (database)
                 └── Render Redis    (seat locks + Socket.io pub/sub)
```

This is the starting baseline before the learning track. Everything was
click-configured in two dashboards. There were no
Dockerfiles or automatic pull-request checks. A manual API race-test
script exists, but it is not yet a CI gate. There is no
infrastructure-as-code. If either account disappeared, rebuilding would
be a manual job from memory and `DEPLOYMENT.md`.

## 2. Where we are going

```text
Customer React website (Vercel) --+
Admin React website (Vercel) -----+-- HTTPS --> GCP API entry point
Future full native mobile -------+                 |
                                               API container
                                                /       \
                                      PostgreSQL         Redis

GitHub CI -> verified images -> Artifact Registry -> controlled backend deploy
Later: Cloud SQL / Kubernetes / Terraform / monitoring learning labs
Final paid backend topology follows minimum-cost review; frontends stay Vercel
```

### Where does each piece live, and why?

| Piece | Hosting plan | Why this choice |
|---|---|---|
| **Frontends** (web, admin) | Existing Vercel deployments | Learner's chosen low-cost hosting; images built in earlier phases remain learning artifacts |
| **API** | Docker on one small GCP VM first; GKE as a later time-bounded lab | Existing HTTP/Socket.IO business APIs serve web/admin and future full mobile; no frontend fleet required |
| **Database** (Postgres) | Isolated fresh demo DB on the VM first; Cloud SQL export/restore lab in Phase 6 | Learn managed backups/recovery without making an always-on paid database a prerequisite; final hosting follows cost review |
| **Redis** | Private Compose service first; StatefulSet learning later | Seat locks/pub-sub need tested recovery; durable booking constraints remain the source of truth |
| **Docker images** | **Artifact Registry** | GCP's private Docker image store |
| **Routing + HTTPS** | Nginx on API VM first; Ingress/Gateway/cert-manager later labs | HTTPS API and tested Vercel session/proxy/Socket.IO integration; browser sites remain on Vercel |
| **Secrets** (JWT, Stripe, …) | **Secret Manager** → Kubernetes Secrets | Never in git, never in images |

### One design improvement we'll make along the way

Today the frontends call the API on a **different domain**
(`vercel.app` → `onrender.com`). That needs CORS, `SameSite=None`
cookies, and an API URL baked into the frontend at build time.

With Vercel retained, verify direct HTTPS API cookies/CORS or a same-origin
HTTP rewrite/proxy with correct cookie/path handling. Test Socket.IO separately;
do not assume an HTTP proxy supports WebSockets or that SameSite=None alone
overcomes browser cookie policy. Vite API/socket settings require a frontend
redeploy to take effect. Keep UI/business screens intact unless a concrete
integration fix is required. Local same-origin Docker lessons remain valid;
they are not proof the new hybrid deployment works.

---

## 3. Cost control (read this before creating anything)

### Initial learning estimate — 8 December 2026

Learner-supplied calculator results, with GKE and load-balancer screenshots:

| Component | Configuration assumption | Monthly USD |
|---|---|---:|
| GKE | One zonal cluster, two Spot e2-medium nodes, six hours/day each; 30 GiB balanced boot disk per node | 83.61 |
| GKE management credit | Conditional: sufficient eligible billing-account allowance; offsets the observed management fee, not node costs | -73.00 |
| Cloud SQL | PostgreSQL Enterprise, db-f1-micro, Mumbai, 730 hours, 10 GB SSD, assumed 10 GB backups, HA off, no commitment | 12.20 |
| Load balancer | Regional Mumbai, one forwarding rule, zero traffic inputs to isolate fixed charge | 21.90 |
| Artifact Registry | Initial 3 GiB image-storage allowance; calculator reports applicable storage free tier | 0.25 |
| **GKE scenario base subtotal** | **With eligible management credit** | **44.96** |
| Internet/other traffic allowance | Assumed small demo traffic, initially up to 10 GiB/month internet outbound; not measured or entered into unclear calculator traffic fields | 5.00 |
| Supporting-services allowance | Node public IPv4 if used, Redis persistent volume, Terraform state bucket, secrets, logs/metrics/API operations; unmeasured | 5.00 |
| Contingency | Additional planning reserve, not a Google price | 5.00 |
| **Initial planning budget** | **Rounded from USD 59.96, before taxes/currency conversion** | **about 60/month** |

This is an initial **learning scenario**, not a validated production quote
or spending cap. Nodes run for 180 hours/month each, so the application
will not be available around the clock. Spot interruptions, small database
capacity, no database HA, and untested workload fit are explicit limitations.
Before each cloud deployment, recalculate using the actual configuration,
image sizes, traffic and required availability. Paid Cloud NAT, paid image
scanning, extra clusters/databases, large logs/metrics, and extra services
are not assumed; price them separately if the design requires them.

The calculator's **USD 122.78** includes the temporary VM (USD 4.82) and
GKE's gross USD 73 management fee. For the GKE replacement scenario, remove
the temporary VM and apply only the eligible management credit:
`122.78 - 4.82 - 73 = 44.96`. Without that credit, the GKE scenario base is
USD 117.96, before allowances. Never set the real cluster count to zero to
simulate a billing credit. Allowances are not confirmed service prices.

The earlier **VM-based practice scenario** is separate: VM USD 4.82
(180 hours/month, balanced 10 GB), SQL USD 12.20, and about USD 3.65 for
one static VM IPv4 retained for 730 hours = USD 20.67 before registry,
traffic and other usage. GKE replaces that temporary VM and its address;
do not include them as permanent additions to GKE. The same calculator VM
was about USD 16/month at 730 hours. VM retained-disk hours must be checked
against actual lifecycle before deployment.

### Evidence and open assumptions

- Learner confirmed the calculator total: VM 4.82 + GKE 83.61 + SQL 12.20
  + load-balancer base 21.90 + registry 0.25 = USD 122.78/month.
- GKE screenshot: management 73.00, machine cost 8.81, boot disks 1.80;
  two Spot nodes in Mumbai. Node-time summary says 12 Hours without period;
  verify per-node/day units again before provisioning. The intended model
  is two nodes × six hours/day, about 360 aggregate node-hours/month.
- Networking screenshot labels traffic as per second, while Google's
  guide describes monthly amounts. Zero inputs isolate the base cost;
  the USD 5 traffic allowance does not establish real usage or a rate cap.
- If public Spot node IPv4s are required, USD 0.0025/hour × 360 node-hours
  is about USD 0.90/month, provisionally within the supporting allowance.
  Public/private-node design, NAT need and organization policies are
  unverified. Load-balancer forwarding-rule IP pricing differs; avoid
  adding a VM-attached-address fee to the load-balancer frontend.
- Logging has a first 50 GiB/project/month storage allotment; the estimate
  assumes small demo logs and no extra retention/paid telemetry features.
  Secret Manager has limited free versions/accesses per billing account;
  the supporting allowance covers modest excess, not unlimited usage.
- The USD 10 non-compute/traffic allowances are assumptions, not guarantees.
  Record actual cost and remaining trial credit privately during use.

Sources checked 8 December 2026:
[GKE](https://cloud.google.com/kubernetes-engine/pricing),
[network/IP](https://cloud.google.com/vpc/network-pricing),
[load balancing](https://cloud.google.com/load-balancing/pricing),
[Artifact Registry](https://cloud.google.com/artifact-registry/pricing),
[logging/monitoring](https://cloud.google.com/products/observability/pricing),
and [Secret Manager](https://cloud.google.com/secret-manager/pricing).

**Day-1 monitoring (chosen during Phase 0):** monthly **INR 10,000**
alerts-only budget scoped to the ShowTime project and all services, with
actual-spend thresholds at **25%, 50%, 75%, 100%** (INR 2,500 / 5,000 /
7,500 / 10,000). Enable billing-admin/user email notifications. Exclude
promotional credits from the budget calculation to track credit-consuming
usage. This replaces the original USD alert examples; it is a monitoring
threshold, not a verified infrastructure estimate or spending permission. The free trial does not charge your card unless you manually
upgrade to a paid account; verify the current terms for your account.
Standard budget alerts notify you; they do **not** automatically stop
spending. Record a cleanup checklist and trial-expiry reminder. Stopped
services may still incur storage and other charges. Keep a way to rebuild
the lab after cleanup rather than assuming it will stay online forever.

Region: pick one close to your users and use it everywhere. For
example, `asia-south1` (Mumbai) for India, or `us-central1` otherwise.

---

## 4. The phases

Every phase follows the same loop:

1. **Learn:** read the concept summary (below) and ask the assistant anything
   that's unclear.
2. **Build:** The assistant writes the files and explains them. You read every
   line before running anything.
3. **Run:** you execute the commands and check the result.
4. **Record:** fill in a [JOURNAL.md](JOURNAL.md) entry.
5. **Ship:** commit on a branch, open a pull request, merge.

### Agreed schedule: six hours daily

The learner selected **six focused hours per day**, targeting **14 working
days / 84 hours**. Use two three-hour blocks with a substantial break.
Learning, debugging, verification, journal writing, and commits all count
inside those six hours. Allow extra days if required; completion criteria
remain unchanged. No start date or fixed calendar deadline is set.

| Working day | Focus and expected evidence |
|---|---|
| 1 | Phase 0: tools, Linux/networking, Git workflow, GCP project, budget alerts, cost estimate and cleanup plan |
| 2 | Phase 1: API/web/admin Docker images; explain Dockerfiles and verify each app |
| 3 | Phase 2: Compose stack; booking and live updates across two browser tabs |
| 4 | Phase 3: CI, race/auth/booking tests, image scan, branch protection |
| 5 | Phases 4–5: Artifact Registry, VM, Nginx/HTTPS, logs/troubleshooting and VM cleanup |
| 6 | Phase 6: Cloud SQL, secrets, staging/production data isolation |
| 7 | Phase 6 completion: verified restore, compatible migration exercise and catch-up |
| 8 | Phase 7: local Kubernetes, health probes, shutdown, Redis recovery and rollback |
| 9 | Phase 8: GKE, controller decision, routing and HTTPS |
| 10 | Phase 8 completion: two-pod booking/events, live rollout/reconnect and node-failure exercises |
| 11 | Phase 9: staging automation, production approval, immutable promotion and rollback |
| 12 | Phase 10: Terraform import, no-change plan and safe staging rebuild |
| 13 | Phases 11–12: dashboards, alert/diagnosis exercise and security review |
| 14 | Phase 13: rehearsed/verified cutover, observation, cleanup and final documentation |

This is a target allocation, not evidence of completion. Keep the phases
in order and carry unfinished checks into the next day. In particular,
cloud provisioning, DNS/certificates, required observation time, and
troubleshooting may extend the calendar. Never shorten a recovery or
cutover check to fit Day 14. Reassess the remaining effort after Days 3
and 7 using actual progress.

Within each three-hour block, aim for 30 minutes of concepts/review,
100 minutes of practical work, 30 minutes of verification and explanation,
and 20 minutes of journal/commit work. Adjust the split to the task.

---

### Phase 0: Setup and Git workflow

**Goal:** tools installed, GCP account safe, and a professional Git
workflow in place.

**Concepts**
- **Linux:** files, permissions, users, processes, signals, environment
  variables, service logs, and disk/memory inspection.
- **Networking:** IP addresses, ports, DNS, TCP, HTTP, TLS, and the
  difference between localhost, a container network, and a VPC.
- **Troubleshooting tools:** practise `curl`, `dig`, `ss` on the Linux VM
  (`lsof -i` on macOS), `ps`, `df`, and `docker logs`. Explain what each
  result tells you rather than memorising commands.
- **Branching workflow:** `main` always works. Every change happens on
  a branch (`devops/phase-1-docker`), goes through a **pull request**,
  and gets merged. In Phase 3 we lock `main` so nothing reaches it
  without passing checks.
- **GCP project:** a container for all your cloud resources, billing,
  and permissions. Delete the project and everything inside goes with
  it.
- **IAM (Identity and Access Management):** who can do what. "Least
  privilege" means giving each person or robot only the permissions it
  needs.

**Steps**
- [x] Verify installed tools and install/configure missing tools. The
      Day 1 inventory found Git 2.54.0, Node 24.15.0, npm 11.12.1, Docker
      CLI/engine 29.4.1, kubectl 1.34.1, Terraform 1.16.3, and Homebrew
      7.0.13. The initial Docker engine issue is resolved. Follow-up checks
      verified Google Cloud SDK 594.0.1, Helm 4.3.2, and gh 2.106.1.
      The hello-world container test and GitHub login (`tsaha02`) passed. See the
      journal for evidence and the handoff for the next check.
- [x] Create the GCP account (free trial) and a dedicated project. Learner
      confirms the intended organization and linked billing; identifiers
      remain private. Screenshot confirms trial expiry 5 March 2027.
- [x] Set **budget alerts** (Billing → Budgets & alerts). Learner confirmed
      saving the monthly INR 10,000 monitoring budget after threshold and
      email instructions. See journal for observed versus reported evidence.
- [x] Initialize gcloud and set the intended account/project and compute
      defaults. Learner output confirms active configuration `default`,
      region `asia-south1` and zone `asia-south1-a`. `gcloud init` can
      handle login; a separate login is unnecessary if already authorized.
- [x] Commit this `devops/` folder on a branch and open your first PR.
      Progress commits `1b53614` and `8f61aef`;
      [PR #1](https://github.com/tsaha02/showtime/pull/1) merged into main
      as `1039200`, verified 8 December. All three Vercel checks passed
      on the final PR head. Local main was updated and clean.

**Done when:** `gcloud config list` shows your project and budget
alerts exist. Explain a browser request from DNS lookup to HTTP response;
record a tools/version inventory, cost estimate, and cleanup plan.

**Current status (8 December):** setup and Git workflow are complete.
Further foundation exercises/explanations and learner recap are explicitly
deferred, not passed; full Phase 0 learning acceptance is not claimed.
PR #1 is merged. Next implementation phase is Phase 1 when the learner
starts it; preserve the deferred items for a later learning session.

#### Foundation review before finishing Phase 0

Learner requested a consolidated Bengali-English explanation on 8 December,
followed by Git work in the next prompt. Explain the following with ShowTime
examples. Reading an explanation is not evidence that an exercise ran.

**Latest learner decision (8 December):** further exercises, explanations
and recap are deferred for now. Proceed with the Git progress checkpoint
without requesting those results. Keep the learning items below available
for later; they are not completed exercises or current prerequisites to
committing/pushing documentation.

- **Request journey:** DNS looks up a name's network address; IP and port
  identify the destination service. In a TCP-based HTTPS example, TCP
  provides reliable ordered byte delivery, TLS protects the connection and
  checks the server's certificate, and HTTP defines requests/responses.
  A response can have status, headers and body. A successful request does
  not prove the entire application works. TLS does not fix application bugs.
- **Network boundaries:** localhost refers to the calling program's own
  network environment. A visitor's browser and separate Docker containers
  do not share one localhost. Compose service names such as postgres are
  discoverable on their shared network; variables hold configuration, not
  the connection itself. A GCP VPC is a logically isolated cloud network;
  routes, firewall rules and service permissions still control access.
- **Operating system:** macOS and Linux are different systems with related
  command-line concepts. A shell interprets commands. Files/directories have
  owners, groups and permissions. For files r/w/x mean read/change/execute;
  directory permissions concern listing, entry and entry creation/removal.
  Least privilege avoids giving everyone write access. Explain symbolic
  permissions and 755/644/600 without changing project permissions.
- **Running programs:** a process has a PID; PPID identifies its parent.
  Ctrl-C normally sends SIGINT to the foreground job; SIGTERM requests
  termination, while SIGKILL prevents normal shutdown handling. Use only a
  disposable lesson process to practise stopping one.
- **Configuration, logs and capacity:** environment variables supply process
  settings; secrets must not be printed or committed. Logs record events and
  errors. RAM is working memory, disk retains stored data; disk exhaustion
  and memory pressure are different problems. An open local port does not
  prove internet reachability.
- **Cloud choices:** the temporary VM teaches a single-server deployment;
  Cloud SQL stores durable relational data; GKE coordinates containers on
  worker machines; a load balancer receives/distributes traffic; Artifact
  Registry stores packaged application images. Explain project/IAM,
  region/zone, CLI defaults, runtime/storage/traffic cost assumptions and
  cleanup before deployment. Disk-type comparisons remain in Phase 5.

New local practice to be run by the learner, not the assistant:

| Exercise | Expected observation |
|---|---|
| `lsof -nP -iTCP -sTCP:LISTEN` on macOS | Local listening programs, PIDs and numeric ports; no rows can be normal. Later use ss on the Linux VM. |
| `SHOWTIME_LESSON_MESSAGE='hello-showtime' node -e 'console.log(process.env.SHOWTIME_LESSON_MESSAGE)'` | Prints hello-showtime; the setting applies to this command, with no secret values. |
| In the same terminal: start sleep 300 in background, save its PID, inspect with ps, send SIGTERM only to that PID, then check ps again | Own disposable process is visible before termination and absent afterward. No application or cloud service is targeted. |
| `top -l 1 -n 0` on macOS | One system summary including physical memory; do not interpret all used RAM as a leak. df disk inspection was already reported earlier. |
| Run a named local hello-world container, read its docker logs, then remove only that exited demonstration container | Logs remain readable after the program exits; the named demonstration container is removed. This teaches logs/lifecycle rather than repeating the earlier installation check. |

Before final phase acceptance, record simple exercise outcomes and one short
learner explanation of the request journey. Do not request raw account
configuration or private identifiers. No new cloud deployment is needed.

#### Cleanup plan for practice sessions

**Current checkpoint (8 December):** learner confirms no real cloud VMs,
databases or clusters were created; the exercise used the pricing
calculator. Nothing from the calculator needs deleting. Keep the dedicated
project, organization, linked billing, budget alerts and CLI setup.
This is learner confirmation, not an independent resource inventory.

Closing the laptop does not stop cloud services. After future deployments,
use this checklist and record resources intentionally left running and why.

| Resource | What to check after the exercise |
|---|---|
| Temporary VM | Stop it for a short planned pause, or delete it once that exercise is finished and required data is saved. Recheck retained disks and addresses separately. |
| GKE nodes/cluster | For a planned pause, scale the intended lab node pool down; the app becomes unavailable. For a finished disposable lab, remove its cluster after checking retained resources. A cluster still exists with zero nodes and its management-fee eligibility must be considered. |
| Load balancer | Keeping it provisioned can retain its fixed charge even with no visitors/nodes. Remove the unused lab Service/load balancer when no longer needed; check forwarding rules and backend resources were cleaned up. |
| External IP addresses | Keep those required by active deployments; release unneeded reserved addresses after confirming they are not in use by the demo. Detaching an address does not necessarily stop its charge. |
| Disks, Redis volumes, snapshots | Inspect retained storage separately from VM/cluster status. Preserve required data/backups; remove only the disposable lab copies that are no longer needed. |
| Cloud SQL and backups | Stop only a lab instance that should be offline, or delete a finished disposable instance after a verified export/backup. Account for retained storage/backups and protect production/staging data. |
| Artifact Registry | Apply a cleanup policy to unused old image versions; preserve versions needed for rollback. |
| Secrets, logs and extra services | Remove unused secret versions safely; keep needed audit/debug evidence and set suitable log retention. Check any NAT gateways and other paid services introduced later. |
| Terraform state | Preserve the state bucket and state needed for managed resources. Review the plan before destroy; never destroy shared or production resources to clean staging. |
| Billing | Review actual usage/credits privately after reporting catches up; record checks and remaining resources without identifiers or secrets. Alerts notify rather than stop spend. |

Keep Vercel/Render live until Phase 13 cutover has passed its checks.
Do not delete the entire project, organization or billing account as a
routine end-of-day cleanup. When a future resource actually exists, review
its lifecycle and the exact target before supplying deletion commands.

---

### Phase 1: Docker (containerize the three apps)

**Goal:** each app runs as a Docker image that works the same on your
laptop, in CI, and in the cloud.

**Concepts**
- **Image vs container:** an *image* is a frozen package (code +
  Node + libraries). A *container* is a running instance of an image.
  Think "class vs object".
- **Dockerfile:** the recipe that builds an image, one instruction per
  line.
- **Multi-stage build:** stage 1 has all the build tools and compiles
  the code. Stage 2 copies *only* the output into a small, clean
  image. Smaller image = faster deploys and fewer security holes.
- **Layer caching:** Docker reuses unchanged steps. Copying
  `package.json` before the source code means `npm install` doesn't
  re-run every time you edit a file.
- **`.dockerignore`:** keeps `node_modules`, `.env`, and `.git` out of
  the image (secrets leak this way).
- **Build-time vs runtime config:** Vite bakes `VITE_*` variables into
  the JavaScript at *build* time, while the API reads env vars at
  *run* time. This difference matters a lot for Docker.
- **Nginx (role #1):** a fast web server. For the frontends, it serves
  the static `dist/` files and falls back to `index.html` so React
  Router URLs like `/movies/123` work on refresh.

**What we'll build**
- `apps/api/Dockerfile`: multi-stage, monorepo-aware (builds
  `packages/shared` first), runs `prisma generate`, runs as a
  non-root user.
- `apps/web/Dockerfile` and `apps/admin/Dockerfile`: build with Node,
  serve with `nginx:alpine`.
- `devops/nginx/spa.conf`: Nginx config with SPA fallback, gzip, and
  long cache headers for hashed assets.
- `.dockerignore` at the repo root.
- Small code change: let the frontends use a relative `/api` URL (see
  "One design improvement" above).

**Done when:** `docker run` starts each image, the API answers
`/health`, and you can explain every line of each Dockerfile.

**Checkpoint, 9 December:** implementation merged in PR #2 (merge commit
d4a456b); all three Vercel/preview checks passed on head aae1710. Local main
is synced and was clean before the subsequent documentation update.
Runtime checks are learner-reported. Remaining Dockerfile explanations
are explicitly deferred; full learning acceptance stays open. Phase 2
runtime work is now checked on its separate branch and PR #3. Do not
repeat Phase 1 work or PR.

**Interview check:** Why multi-stage? Why not run as root? What's the
difference between `CMD` and `ENTRYPOINT`? Why do layer order and
`.dockerignore` matter?

---

### Phase 2: Docker Compose (the whole stack on your laptop)

**Goal:** one command (`docker compose up`) starts Postgres, Redis, the
database migration, the API, both frontends, and an Nginx gateway in
front of them, mirroring the production layout.

**Concepts**
- **Docker Compose:** a YAML file describing several containers and
  how they connect.
- **Networks:** containers talk to each other by service name
  (`postgres:5432`), not `localhost`.
- **Volumes:** data that survives container restarts (your database
  files).
- **Healthchecks + `depends_on`:** don't start the API until Postgres
  is actually ready.
- **One-off jobs:** run `prisma migrate deploy` once, then exit. This
  becomes a Kubernetes *Job* later.
- **Nginx (role #2): reverse proxy.** One entry point that routes `/` to
  web and `/api` + `/socket.io` to the API, including the WebSocket
  "upgrade" headers Socket.io needs.

**What we'll build:** `docker-compose.yml` and
`devops/nginx/gateway.conf`.

**Runtime checkpoint, 9 December:** local runtime acceptance checked;
[PR #3](https://github.com/tsaha02/showtime/pull/3) is merged (392b536).
All three Vercel/preview checks passed on head 6dec199; local main was synced.
Assistant checked gateway/API/Postgres/Redis health, migration exit 0 and all
three Nginx configurations, directly observed a guest mock booking and live
booked-seat update in another session, and repeated the seed without changing
fixture/booking counts. Learner confirmed login, hold/release, Find Booking
and restart persistence; exact restart commands were not supplied. Recreation
and backup restore are not claimed. See [PHASE-2.md](PHASE-2.md) for workflow
and evidence limits. Guide/PDF updated at this phase boundary; learning
acceptance is separate from successful runtime checks.

**Done when:** you can book a seat end-to-end at `http://localhost`,
with live seat updates working across two browser tabs.

---

### Phase 3: CI with GitHub Actions

**Goal:** every pull request is automatically checked. Broken code
can't be merged.

**Verified checkpoint:** all four implementation milestones passed.
[PR #4](https://github.com/tsaha02/showtime/pull/4) merged as 45c11fc on
9 December. Final docs head 0958a8e passed all six checks in run 48318004139;
merged main passed the three CI jobs in run 48340216609. Both deliberate
failure/fix demos and ready-state merge blocking were observed. Earlier
implementation report evidence confirms normal test/cleanup 0 and runtime
scans 0 HIGH/0 CRITICAL, scoped to those runs. See [PHASE-3.md](PHASE-3.md).
Phase 0/1 deferred learning stays open; no need to repeat closed Phase 3 work.

**Concepts**
- **CI (Continuous Integration):** every change is automatically
  built and tested the moment it's pushed, so problems are caught in
  minutes, not after deployment.
- **Workflow / job / step / runner:** a *workflow* (YAML in
  `.github/workflows/`) contains *jobs*, which contain *steps*, which
  run on a *runner* (a temporary VM GitHub gives you).
- **Triggers:** `on: pull_request`, `on: push`.
- **Caching:** reuse npm download cache to reduce repeated downloads;
  `npm ci` still installs locked dependencies. Docker cache use is a separate
  optimization, not a completion requirement.
- **Image scanning:** **Trivy** checks images for known
  vulnerabilities (CVEs).
- **Branch protection:** GitHub refuses to merge into `main` unless CI
  passes.

**What we'll build:** `.github/workflows/ci.yml`, which runs install,
lint, typecheck, behavioural tests, build, Docker build of all three images, and a Trivy
scan. We'll also add Dependabot for dependency updates.

**Behavioural tests (required, not just successful builds)**
- Inspect and adapt the existing `apps/api/scripts/race-test.ts`
  (`npm run test:race --workspace=apps/api`) to run against disposable CI
  Postgres/Redis and test data; never point CI at the live demo database.
- Verify conflicting customers cannot book the same seat and assert the
  expected database result.
- Add an authentication and basic booking integration test.
- In Phase 8, extend the checks to two API instances and verify event
  delivery to clients connected to different instances.
- Keep Stripe in test mode; stub paid/external services in automated tests.
  Use `npm ci` with the lockfile for reproducible CI installs.

**Done when:** you open a PR with a deliberate type error, watch it go
red, fix it, and watch it go green. A deliberately broken booking
constraint also makes the behavioural test fail. `main` is protected.

---

### Phase 4: GCP foundations and Artifact Registry

**Goal:** understand the GCP basics and push your images to Google's
registry by hand. (Automation comes in Phase 9. Do it manually once
first so you know what the automation does.)

**Checkpoint, 10 December:** technical publication checks verified on
devops/phase-4-gcp, merged in
[PR #14](https://github.com/tsaha02/showtime/pull/14) as fef20bf. Local main,
origin/main and GitHub main were verified synced. Three linux/amd64 images carry source 45c11fc,
actual exact-image scans show 0 HIGH/0 CRITICAL, and real remote-manifest/
digest-pinned pull receipts match each configuration ID/platform/revision.
See [PHASE-4.md](PHASE-4.md) and [safe identity evidence](phase4-verification.json).
Initial billing view is checked (empty service table; reporting follow-up remains).
Final PR head 15982bd passed all six checks in run 48385169085; the earlier
857de8f run also passed with downloaded behaviour/scan receipts reviewed.
Main CI 48387034144 also passed all three jobs on merged fef20bf. Learner recap/guide review
and billing reporting follow-up remain. No new cloud app runtime claimed. Phases 5–13 are the
nine future phases after this phase closes; deferred lessons remain separate.

**Concepts**
- **Regions and zones:** a region is a city (`asia-south1`). Zones are
  separate data centers inside it (`asia-south1-a`).
- **APIs:** each GCP service must be enabled before use
  (`gcloud services enable ...`).
- **Service accounts:** identities for *programs*, not people. Your
  CI pipeline and your pods will each get one.
- **VPC:** your private network in GCP.
- **Artifact Registry:** private Docker registry. Image naming:
  `REGION-docker.pkg.dev/PROJECT/REPO/IMAGE:TAG`.
- **Image tags:** never deploy `:latest` in production. Tag with the
  git commit SHA so you always know exactly which code is running.

**Done when:** all three images are in Artifact Registry, tagged with a
commit SHA, and you can explain the image URL format.

---

### Phase 5: First cloud deploy on a single VM (Nginx + HTTPS by hand)

**Latest checkpoint, 22 December:** GCP API/Postgres/Redis and public HTTPS
are deployed according to learner reports; both Vercel frontends' login,
page refresh/logout/login and customer-to-admin booking flow are reported
working. Manual restart/persistence and public HTTPS after boot are reported
passed. Remaining live-update, permissions/provider, current image audit,
backup/recovery, capacity and cost checks remain open. Learner chose to defer
them, commit/push this implementation checkpoint, then start full customer/admin
mobile. Resume deferred Phase 5 acceptance before Phase 6; this supersedes the
earlier requirement to finish every Phase 5 check before beginning mobile.
See CONTINUE.md and MOBILE_PLAN.md for the exact handoff; no phase completion
or old deployment retirement is claimed.

**Checkpoint, 10 December:** branch `devops/phase-5-vm` verified at merged
main fef20bf. [Phase 5 plan](PHASE-5.md) is prepared with five milestones and
revised US Free Tier candidate e2-micro/1 GB RAM/30 GB Standard disk,
demo-hour ephemeral IP, isolated demo data and scoped access. Learner chose
the US cost option; initial 4 GB/Mumbai/Balanced proposal is superseded.
Quote review, deployment files and all cloud provisioning remain unexecuted.
An extra migration/seed tooling image is needed; the three published runtime
images do not include those tools. No existing local/Render data is reused.

**Interview order update:** learner chose fresh demo data and reports old
Render PostgreSQL "Expired / Suspended". Complete Phase 5's GCP backend/data
and both Vercel frontend integrations with all practical checks, then insert
the full customer AND admin Android React Native app before Phase 6. The
earlier small-MVP/4-5 hour scope is superseded; see [MOBILE_PLAN.md](../MOBILE_PLAN.md).
Resume Phases 6-13 afterwards; preserve every learning phase. Tonight's target
is verified web/admin backend readiness, not mobile implementation.
Cloud SQL is not required to run Phase 5 API/Postgres/Redis on one VM. Old
deployment deletion is not a prerequisite and remains a separate verified
cleanup/cutover decision; no old resources have been removed by this work.

**Goal:** run ShowTime's backend/data on one Linux VM using Docker Compose
behind Nginx/HTTPS, and make existing customer/admin Vercel apps work against it.
This is the best way to *really* learn Linux, SSH, firewalls, and
Nginx before Kubernetes hides those details from you.

**Concepts**
- **Compute Engine VM:** a Linux server you rent by the hour.
- **Storage lesson before provisioning:** boot disk versus RAM; Standard,
  Balanced and SSD persistent disks; size versus performance; choosing
  for ShowTime; what is retained and charged after stopping/deleting a VM.
  Calculator comparison in Phase 0 does not count as learning these topics.
- **SSH and firewall rules:** only ports 22, 80, and 443 open.
- **External IP:** compare demo-hour ephemeral IPv4 (released on stop) with
  a separately priced short static-IP reservation. Static IP stabilizes a
  nip.io hostname but keeps billing while reserved; rehearse hostname/TLS
  after IP changes. No permanent reserved address by default for this demo.
- **nip.io:** free DNS. `anything.34.12.56.78.nip.io` resolves to
  `34.12.56.78`, so no domain purchase is needed.
- **HTTPS with Let's Encrypt (certbot):** free TLS certificates and
  automatic renewal.
- **Nginx (role #3): TLS termination.** Nginx handles HTTPS and
  passes plain HTTP to your containers.

**Operations practice:** inspect container and proxy logs, trace an HTTP
request with a request ID, check listening ports, and diagnose one broken
DNS/proxy/backend configuration. Add a basic uptime check now; Phase 11
expands observability. Record cleanup for the VM, disks, and reserved IP.

**Done when:** existing Vercel customer/admin apps work end-to-end against
the VM's HTTPS API, required feature/session/live-update/persistence/capacity
checks pass, you can diagnose a failed request from logs/network evidence,
and the journal records actual execution. Then clean up unused lab resources,
preserving the verified active backend/demo data; apply tested idle-stop rules.

---

### Phase 6: Managed database (Cloud SQL) and secrets

**Goal:** learn managed Postgres and secrets using an isolated copy of the
verified Phase 5 demo database. Learner chose fresh demo data for the interview;
do not claim old Render records were migrated. If old records are later needed,
review their recoverability separately. Provision this paid lab only for the
required learning/check window; permanent Cloud SQL hosting needs cost review.

**Concepts**
- **Managed vs self-hosted database:** with Cloud SQL, Google handles
  backups, patching, failover, and disk. That's why the database is
  the one thing we don't put in Kubernetes.
- **Private IP:** the database is reachable only from inside your
  VPC, never from the public internet.
- **Backups and point-in-time recovery:** how you undo a disaster.
  We'll practise a restore.
- **`pg_dump` / `pg_restore`:** export the verified Phase 5 demo database,
  restore into an isolated Cloud SQL target and compare data. Use Render as
  a source only if separately requested and an actual export is available.
- **Migrations in deployment:** `prisma migrate deploy` runs as a
  separate step *before* the new API version starts (not inside the
  API's startup).
- **Secret Manager:** encrypted, versioned, access-logged storage for
  `JWT_SECRET`, `STRIPE_SECRET_KEY`, and the rest.

**Environment isolation:** use separate staging and production database
names and least-privilege users, Redis instances, and secrets. A single
Cloud SQL instance may host both databases for the lab to save cost; this
still shares an instance failure domain. Namespace separation alone does
not isolate data. Never use production credentials in staging or CI.

**Migration safety:** practise an expand/contract change: add compatible
schema, deploy code, backfill/verify, then remove old schema in a later
release. Image rollback does not undo a schema or data change. Record
what previous application version can still run against the new schema.
Serialize migrations per environment. Keep staging/production releases
from overlapping in the deployment workflow.

**Done when:** Cloud SQL holds a verified copy of the chosen source data, automatic
backups are configured, a restore to a separate database/instance has
been verified, environments cannot access each other's data, and every
secret is in Secret Manager. Nothing secret is in git. Record recovery
time and possible data loss (RTO/RPO), including lab limitations.

---

### Phase 7: Kubernetes basics (locally first, free)

**Goal:** learn Kubernetes on your own laptop with **kind** (or Docker
Desktop's built-in Kubernetes) before spending money on GKE.

**Concepts**

| Object | Plain-English meaning |
|---|---|
| **Cluster / node** | A group of machines (nodes) that Kubernetes manages as one |
| **Pod** | The smallest unit: one or more containers running together |
| **Deployment** | "Keep N copies of this pod running; replace them gradually on update" |
| **Service** | A stable internal name and IP for a set of pods (pods come and go; the Service doesn't) |
| **ConfigMap / Secret** | Configuration and sensitive values injected as env vars |
| **Probes** | *Readiness*: "send me traffic yet?" *Liveness*: "am I stuck? restart me"; startup probes protect slow starts |
| **Job** | Run to completion once (our database migration) |
| **StatefulSet + PersistentVolume** | For apps with data that must survive restarts (our Redis) |
| **Namespace** | A folder inside the cluster (`staging`, `production`) |
| **Resource requests/limits** | How much CPU/RAM a pod reserves and its maximum |
| **Kustomize** | Built into kubectl: one *base* set of YAML plus small per-environment *overlays* |

**What we'll build:** `k8s/base/` (deployments, services, configmap,
redis statefulset, migration job) and `k8s/overlays/local`.

**Health and shutdown contract:** today `/health` only returns `{ ok: true }`.
Keep a lightweight liveness check and add a bounded readiness check for
critical dependencies (Postgres/Redis). A dependency outage should remove
an unready API from traffic, rather than trigger a liveness restart loop.
Use a startup probe where needed. Review the existing SIGTERM handler:
wait for in-flight HTTP work, drain sockets within a deadline, then close
database/Redis clients and exit within the pod termination grace period.

**Done when:** the app runs in kind. You've deleted a pod and watched
Kubernetes recreate it, and you've done a rolling update and a rollback
(`kubectl rollout undo`). Restart Redis during active holds, reconcile
the seat map after reconnect, and prove confirmed bookings remain
protected by PostgreSQL constraints even when temporary locks disappear.

---

### Phase 8: GKE (Kubernetes on GCP) with NGINX Ingress and HTTPS

**Goal:** practise the backend manifests on a real GKE cluster, publicly
reachable over HTTPS, with web/admin still on Vercel. This is a time-bounded
learning lab; permanent paid hosting is a separate cost decision.

**Concepts**
- **GKE Standard, zonal, Spot node pool:** the cheap and educational
  setup (see the cost table).
- **Ingress / Ingress Controller:** an *Ingress* is a set of routing
  rules ("host X, path Y → service Z"). The *controller* is the actual
  Nginx doing the routing. It gets one public load balancer IP for
  everything.
  > Many older tutorials use the community `kubernetes/ingress-nginx`
  > project. It was **retired in March 2026**, so we'll use the
  > maintained **NGINX Ingress Controller from F5/NGINX** (installed with
  > Helm). We'll confirm the current recommendation when we install
  > it. The newer **Gateway API** is the long-term successor and is
  > part of this phase: compare `Gateway`/`HTTPRoute` with Ingress and
  record the controller decision. Keep the F5 controller as the planned
  option until maintenance status, WebSocket/affinity support, TLS setup,
  and resource needs are verified. Do not reuse annotations from the
  retired community controller without checking compatibility.
- **Helm:** a package manager for Kubernetes. We use it to install
  *third-party* software (the ingress controller, cert-manager). Our
  own app uses Kustomize.
- **cert-manager:** automatically gets and renews Let's Encrypt
  certificates inside the cluster.
- **WebSockets through Ingress:** Socket.io needs special settings
  (timeouts, upgrade headers). Because we run 2+ API pods, Socket.io
  also needs the Redis adapter (already present) **and sticky sessions if HTTP
  long-polling is enabled**. Redis distributes events; it does not share
  the polling session between API processes. WebSocket-only transport
  avoids the affinity requirement but removes the polling fallback.
  Choose deliberately and test the actual transport through the controller.
- **HPA (Horizontal Pod Autoscaler):** add API pods automatically when
  CPU is high.
- **Workload Identity:** pods get GCP permissions without key files.

**What we'll build:** `k8s/overlays/staging` and
`k8s/overlays/production` (separate namespaces), Ingress, ClusterIssuer,
HPA, and Cloud SQL connection config.

**Done when:** `https://showtime.<IP>.nip.io` and
`https://admin.<IP>.nip.io` work with a valid certificate, and live seat
updates work across clients verified to be connected to different API
pods. Run a conflicting-booking test against the two-pod deployment.
Perform a rolling update with live sockets: clients reconnect and reload
authoritative seat state without losing confirmed bookings. Drain a node
and record the impact, recovery time, and limitations of Spot nodes and
the single Redis instance. Add disruption budgets and pod spreading where
useful, recognising these cannot guarantee protection from Spot eviction.

---

### Phase 9: CD (Continuous Deployment) with GitHub Actions

**Goal:** merging to `main` automatically ships to staging.
Production is one approval click away.

**Concepts**
- **CD:** automating the path from "merged" to "running in
  production".
- **Workload Identity Federation (WIF):** GitHub Actions logs into GCP
  **without a stored JSON key**. GCP trusts GitHub's short-lived token
  instead. This is today's best practice; downloaded key files are a
  common security leak.
- **GitHub Environments:** `staging` deploys automatically.
  `production` requires your manual approval.
- **Immutable tags + rollback:** every deploy uses the commit-SHA image
  tag. Rolling back means redeploying the previous SHA.
- **Deployment strategy:** Kubernetes rolling updates, with readiness
  probes controlling traffic. Verify HTTP availability and socket
  reconnect behaviour instead of assuming zero downtime.

**What we'll build:** `.github/workflows/deploy.yml`, which runs build,
push, migrate (Job), deploy, wait for rollout, and a smoke test against
`/health`.

**Done when:** you change a line of text, merge the PR, and watch it
appear in staging with no manual steps. You approve it to production,
then practise a rollback. Use the exact same image digests for promotion,
keep environment data/secrets separate, serialize releases per environment,
and block promotion if migrations or smoke tests fail. Verify login and
a booking in staging; `/health` alone is not release acceptance. Record
which schema changes permit image rollback and which need a forward fix.

---

### Phase 10: Infrastructure as Code with Terraform

**Goal:** everything you clicked or typed in Phases 4–9 becomes code.
The proof: destroy the staging infrastructure and rebuild it with one
command.

**Concepts**
- **IaC:** infrastructure described in files, reviewed in PRs, and
  reproducible. No more "what did I click 3 weeks ago?".
- **Terraform basics:** providers, resources, variables, outputs,
  `init` → `plan` → `apply`.
- **State:** Terraform's memory of what exists. It's stored remotely
  in a **GCS bucket** with locking, never in git (it can contain
  secrets).
- **Modules:** reusable chunks (network, database, cluster).
- **`terraform plan` in CI:** PRs show exactly what will change in
  the cloud before anyone approves.

**What we'll build:** `infra/terraform/` for VPC, Cloud SQL, GKE,
Artifact Registry, service accounts, WIF, and Secret Manager entries
(not the values). Import manually created resources before expecting a
no-change plan. Use protected remote state and document which resources
are shared. Destroy/recreate only staging-owned resources: a shared Cloud
SQL instance, production database, or remote-state bucket must survive.
Use deletion protection and review the plan before any destructive lab.

**Done when:** `terraform plan` shows no changes against the live setup.
You've destroyed and recreated staging successfully.

---

### Phase 11: Monitoring, logging, and alerts

**Goal:** expand the logs, request IDs, health checks, and basic uptime
monitoring introduced in earlier phases into operational dashboards and
actionable alerts.

**Concepts**
- **The three pillars:** *logs* (what happened), *metrics* (numbers
  over time), and *traces* (one request's path).
- **Cloud Logging:** all container output is collected automatically.
  We'll switch the API to structured JSON logs so you can filter by
  level or route.
- **Cloud Monitoring:** dashboards for CPU, memory, restarts, request
  latency, and Cloud SQL connections.
- **Uptime checks + alerting:** email alerts when `/health` fails or
  error rates spike.
- **SLI/SLO (intro):** e.g. "99% of requests succeed under 500 ms".
- Optional: **Google Managed Prometheus + Grafana**, the industry
  standard.

**Done when:** you deliberately break the API, receive an alert email,
find the cause in the logs, and fix it.

---

### Phase 12: Security hardening

**Goal:** production-grade security basics.

**Checklist**
- [ ] Containers run as **non-root** with read-only filesystems where
      possible.
- [ ] Resource requests/limits on every pod.
- [ ] **NetworkPolicies:** only the API may talk to Redis.
- [ ] Least-privilege IAM for each service account (audit every role).
- [ ] Secrets only in Secret Manager. GitHub secret scanning and
      Dependabot are on.
- [ ] Trivy blocks images with critical vulnerabilities.
- [ ] Cloud SQL: private IP only, SSL enforced, backups verified.
- [ ] GKE: auto-upgrades on, Shielded Nodes on.

---

### Phase 13: Cutover, cleanup, and final documentation

**Goal:** verify ShowTime's GCP backend/data cutover and recovery, with
customer/admin frontends remaining on Vercel.

**Steps**
- [ ] Rehearse the cutover and restore first. Record the maintenance
      window, checks, rollback boundary, and acceptable downtime.
- [ ] Freeze booking/admin writes on the old deployment, let in-flight
      work finish, then take the final Render snapshot/export. Keep the
      old database read-only while verifying the import.
- [ ] Final data sync from the active source database to the chosen GCP target
      (`pg_dump` / `pg_restore`); choose final hosting against the demo's
      minimum-cost requirement, not an assumed always-on paid topology;
      compare row counts and key booking/payment relationships. Do not
      use the destructive demo seed as a migration mechanism.
- [ ] Switch traffic/frontend URLs, run acceptance checks, then enable
      writes only on GCP. Once new writes exist, reverting traffic alone
      would lose/diverge data: reconcile data or forward-fix explicitly.
- [ ] Full end-to-end test on production: register, login, book with
      a Stripe test card, admin panel, and live seat updates.
- [ ] Retain a verified backup and a defined observation window. Shut
      down unused Render services only after acceptance and recovery checks
      pass. Keep both Vercel frontend projects; no mandatory frontend removal.
      Remove unused Render Redis as well; confirm data retention before
      deleting the old database.
- [ ] Rewrite `DEPLOYMENT.md` with verified GCP operational instructions
      and update the live URLs in `README.md`.
- [ ] Remove `render.yaml`.
- [ ] Cost review: delete anything unused (old images, test VMs, disks).
- [ ] Write a one-page summary for your boss: architecture diagram,
      what each tool does, and what you learned (drawn from your
      journal).

---

## 5. Files this project will gain

```
showtime/
├── .dockerignore                     Phase 1
├── docker-compose.yml                Phase 2
├── .github/
│   ├── dependabot.yml                Phase 3
│   └── workflows/
│       ├── ci.yml                    Phase 3
│       └── deploy.yml                Phase 9
├── apps/api/Dockerfile               Phase 1
├── apps/web/Dockerfile               Phase 1
├── apps/admin/Dockerfile             Phase 1
├── k8s/
│   ├── base/                         Phase 7
│   └── overlays/{local,staging,production}/   Phases 7–8
├── infra/terraform/                  Phase 10
└── devops/
    ├── README.md                     this plan
    ├── JOURNAL.md                    your log
    └── nginx/{spa.conf,gateway.conf} Phases 1–2
```

## 6. Ground rules

1. **Never commit secrets.** `.env` files stay git-ignored. Real values
   go in Secret Manager or GitHub Secrets only.
2. **One phase = one branch = one pull request.**
3. **Read before you run.** If you can't explain a line, ask before
   running it.
4. **Write the journal entry the same day.** You'll forget the details
   by tomorrow, and the details are the valuable part.
5. **Turn off what you aren't using.** Check the billing page weekly.
6. **Prove each phase.** Save test results, a PR link, relevant logs or
   redacted screenshots, costs, and a short explanation in your own words.
   Planned work is not completed experience.
7. **When something breaks, that's the lesson.** Write down the error
   message, the cause, and the fix. Debugging is most of the job.

## 7. Glossary (quick reference)

| Term | Meaning |
|---|---|
| CI | Automatically build and test every change |
| CD | Automatically deliver/deploy every change that passes CI |
| Container | A running, isolated process created from an image |
| Image | A packaged app plus everything it needs to run |
| Registry | A storage service for images (Artifact Registry, Docker Hub) |
| Orchestrator | Software that runs containers across many machines (Kubernetes) |
| Reverse proxy | A server that receives requests and forwards them to the right backend (Nginx) |
| TLS / HTTPS | Encryption between browser and server |
| IaC | Infrastructure described as code (Terraform) |
| Idempotent | Running it twice gives the same result as running it once (`terraform apply`, `prisma migrate deploy`) |
| Rolling update | Replace pods gradually; verify readiness, capacity, request draining, and socket reconnection |
| Immutable infrastructure | Never patch a running server or container; build a new one and replace it |


## 8. References and maintenance

Check versions and current service terms before each cloud phase. The
repo uses Prisma 5; follow documentation for the installed version rather
than copying commands from a newer major release.

- [Google Cloud free trial](https://docs.cloud.google.com/free/docs/free-cloud-features)
- [Cloud Billing and budget alerts](https://docs.cloud.google.com/docs/get-started/learn-about-billing)
- [GKE Spot VMs and interruptions](https://docs.cloud.google.com/kubernetes-engine/docs/concepts/spot-vms)
- [Ingress NGINX retirement](https://kubernetes.io/blog/2026/01/29/ingress-nginx-statement/)
- [Socket.IO adapters and polling affinity](https://socket.io/docs/v4/adapter)
- [Prisma expand/contract migration concepts](https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/customizing-migrations)

### Regenerating the PDF

From the repository root, after installing the existing npm dependencies:

```sh
node devops/scripts/build-guide.cjs
```

The generator uses the repository's Playwright dependency and a locally
installed Google Chrome, or Playwright Chromium if available. To choose
a different Chrome executable, set `SHOWTIME_CHROME_PATH`. The PDF contains
the complete master plan, journal template/tracker, and restart handoff. Visually inspect
all pages after regeneration.
