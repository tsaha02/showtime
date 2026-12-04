# ShowTime → GCP: DevOps Learning Plan

This is the master plan for moving ShowTime off Vercel + Render and onto
Google Cloud (GCP). Each step teaches one DevOps concept and also
applies it to this real project.

Revision 1.2 — 4 December 2026. The Markdown plan is the source of truth;
[the PDF guide](ShowTime-DevOps-Learning-Plan.pdf) is generated from it.
All phases are planned until completion evidence is recorded in the journal.

- **This file** is the plan: what we'll do, in order, and why.
- **[JOURNAL.md](JOURNAL.md)** is your record: what you actually did,
  the commands you ran, what broke, and how you fixed it. Write in it
  after every working session. It becomes your proof of work for your
  boss and for interviews.

**Continuing in a new chat:** read [CONTINUE.md](CONTINUE.md) for the
current checkpoint and a ready-to-paste restart prompt. Repository
instructions live in [AGENTS.md](../AGENTS.md).

Decisions already made:

| Topic | Decision |
|---|---|
| GCP account | Plan around the advertised **$300 / 90-day free trial**, subject to account eligibility and current terms; confirm before provisioning |
| Domain | No paid domain. Use free **nip.io** hostnames (e.g. `showtime.34.12.56.78.nip.io`), which still get real HTTPS |
| Working style | The assistant writes the files and explains every line. **You run** the commands and click through the console |
| Old deployment | Vercel + Render **stay live** until GCP is fully working, then get shut down after cutover validation (Phase 13) |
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

Everything is click-configured in two dashboards. There are no
Dockerfiles or automatic pull-request checks. A manual API race-test
script exists, but it is not yet a CI gate. There is no
infrastructure-as-code. If either account disappeared, rebuilding would
be a manual job from memory and `DEPLOYMENT.md`.

## 2. Where we are going

```
   Developer ──git push──► GitHub ──► GitHub Actions (CI/CD)
                                       │ 1. lint, typecheck, test, build
                                       │ 2. build Docker images, scan them
                                       │ 3. push images ──► Artifact Registry
                                       │ 4. deploy ───────┐
                                                          ▼
 ┌──────────────────────── GKE cluster (Kubernetes) ──────────────────────────┐
 │                                                                             │
 │  Internet ──► Load Balancer IP ──► NGINX Ingress Controller (HTTPS via      │
 │                                     cert-manager + Let's Encrypt)           │
 │     showtime.<IP>.nip.io   /             ──► web pods   (nginx + React)     │
 │     admin.<IP>.nip.io      /             ──► admin pods (nginx + React)     │
 │     both hosts             /api, /socket.io ──► api pods (Node, 2+ copies)  │
 │                                                    │                        │
 │                                  redis (StatefulSet) ◄┤                     │
 └────────────────────────────────────────────────────┼────────────────────────┘
                                                      │ private network
                                              Cloud SQL (managed PostgreSQL)

 Secrets: Secret Manager → Kubernetes Secrets
 Logs/metrics/alerts: Cloud Logging + Cloud Monitoring
 All GCP resources defined in Terraform (state stored in a GCS bucket)
```

### Where does each piece live, and why?

| Piece | Where on GCP | Why this choice |
|---|---|---|
| **Frontends** (web, admin) | Docker image: **Nginx** serving the built React files, running in GKE | Same deploy process as the API. You also learn Nginx config by writing a real one |
| **API** | Docker image running in **GKE** (Kubernetes), 2+ replicas | Socket.io needs long-lived connections. Kubernetes keeps it running, restarts it if it crashes, and scales it |
| **Database** (Postgres) | **Cloud SQL**, Google's managed Postgres | You don't run databases in containers in production unless you have to. Configure and verify backups and recovery. Select the instance tier and price for the chosen region; HA requires a supported configuration |
| **Redis** | Inside the cluster as a **StatefulSet** | A budget learning choice that teaches StatefulSets and persistent volumes. Losing seat locks affects active customers; test recovery and prove durable booking constraints still prevent double booking |
| **Docker images** | **Artifact Registry** | GCP's private Docker image store |
| **Routing + HTTPS** | **NGINX Ingress Controller** + **cert-manager** | One public IP serves all three apps by hostname and path, with free auto-renewing certificates |
| **Secrets** (JWT, Stripe, …) | **Secret Manager** → Kubernetes Secrets | Never in git, never in images |

### One design improvement we'll make along the way

Today the frontends call the API on a **different domain**
(`vercel.app` → `onrender.com`). That needs CORS, `SameSite=None`
cookies, and an API URL baked into the frontend at build time.

On GCP, the Ingress will send `/api` and `/socket.io` on the **same
hostname** to the API. The frontend can then just call `/api`. The
benefits:

- No cross-site cookie problems.
- **"Build once, deploy anywhere":** the same frontend image works in
  local, staging, and production because it contains no
  environment-specific URL. This is a core DevOps principle.

---

## 3. Cost control (read this before creating anything)

The original **$70–90/month** estimate is a planning placeholder, not a
verified quote or spending guarantee. Before creating resources, record a
current estimate for the selected region and account in the journal.
Confirm free-trial eligibility, expiry, service restrictions, and quotas.

Include node compute, cluster fees/credits, persistent disks, Cloud SQL
compute/storage/backups, load balancers, external IPv4, internet egress,
Cloud NAT if required, logging, image storage, and the temporary VM.
Scaling nodes to zero does not remove all these charges.

| Resource | Estimate to verify | Money-saving rule |
|---|---|---|
| GKE cluster management fee | Free (GKE free tier covers one zonal cluster) | Use a **zonal** cluster, not regional |
| GKE nodes: 2 × e2-medium **Spot** VMs | ~$15–20/mo | Spot VMs are 60–90% cheaper. Scale to 0 nodes when not practising |
| Cloud SQL db-f1-micro | ~$9–12/mo | Stop the instance when not using it for days |
| Load balancer | ~$18/mo | Only one, shared by all three apps via Ingress |
| Phase 5 VM (e2-small) | ~$13/mo | **Delete** it once Phase 5 is done |
| Artifact Registry | Pennies | Add a cleanup policy for old images |

The figures above are historical rough estimates. Recalculate them before
provisioning; validate the proposed node sizes against actual pod requests
and cluster overhead. Two small nodes may not fit every add-on and app.

**Day-1 safety:** set **budget alerts** at $25, $50, $100, and $200
(Phase 0). The free trial does not charge your card unless you manually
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
- [ ] Create the GCP account (free trial) and a project, e.g.
      `showtime-devops`.
- [ ] Set **budget alerts** (Billing → Budgets & alerts).
- [ ] `gcloud init`, `gcloud auth login`, set default project and
      region.
- [ ] Commit this `devops/` folder on a branch and open your first PR.

**Done when:** `gcloud config list` shows your project and budget
alerts exist. Explain a browser request from DNS lookup to HTTP response;
record a tools/version inventory, cost estimate, and cleanup plan.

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

**Done when:** you can book a seat end-to-end at `http://localhost`,
with live seat updates working across two browser tabs.

---

### Phase 3: CI with GitHub Actions

**Goal:** every pull request is automatically checked. Broken code
can't be merged.

**Concepts**
- **CI (Continuous Integration):** every change is automatically
  built and tested the moment it's pushed, so problems are caught in
  minutes, not after deployment.
- **Workflow / job / step / runner:** a *workflow* (YAML in
  `.github/workflows/`) contains *jobs*, which contain *steps*, which
  run on a *runner* (a temporary VM GitHub gives you).
- **Triggers:** `on: pull_request`, `on: push`.
- **Caching:** reuse `node_modules` and Docker layers between runs to
  keep CI fast.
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

**Goal:** get ShowTime live on GCP the "classic" way: one Linux server
running Docker Compose behind Nginx with a Let's Encrypt certificate.
This is the best way to *really* learn Linux, SSH, firewalls, and
Nginx before Kubernetes hides those details from you.

**Concepts**
- **Compute Engine VM:** a Linux server you rent by the hour.
- **SSH and firewall rules:** only ports 22, 80, and 443 open.
- **Static external IP:** an IP address that doesn't change, so your
  nip.io hostname stays valid.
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

**Done when:** ShowTime works over `https://` on the VM, you can diagnose
a failed request from logs and network checks, and your journal records
every command. Then **delete unused VM resources** to save credit.

---

### Phase 6: Managed database (Cloud SQL) and secrets

**Goal:** move Postgres to Cloud SQL, copy the real data from Render,
and store secrets properly.

**Concepts**
- **Managed vs self-hosted database:** with Cloud SQL, Google handles
  backups, patching, failover, and disk. That's why the database is
  the one thing we don't put in Kubernetes.
- **Private IP:** the database is reachable only from inside your
  VPC, never from the public internet.
- **Backups and point-in-time recovery:** how you undo a disaster.
  We'll practise a restore.
- **`pg_dump` / `pg_restore`:** export from Render, import to Cloud
  SQL.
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

**Done when:** Cloud SQL holds a copy of your Render data, automatic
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

**Goal:** run the same manifests on a real GKE cluster, publicly
reachable over HTTPS.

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

**Goal:** GCP becomes the real home of ShowTime.

**Steps**
- [ ] Rehearse the cutover and restore first. Record the maintenance
      window, checks, rollback boundary, and acceptable downtime.
- [ ] Freeze booking/admin writes on the old deployment, let in-flight
      work finish, then take the final Render snapshot/export. Keep the
      old database read-only while verifying the import.
- [ ] Final data sync from Render → Cloud SQL (`pg_dump` / `pg_restore`);
      compare row counts and key booking/payment relationships. Do not
      use the destructive demo seed as a migration mechanism.
- [ ] Switch traffic/frontend URLs, run acceptance checks, then enable
      writes only on GCP. Once new writes exist, reverting traffic alone
      would lose/diverge data: reconcile data or forward-fix explicitly.
- [ ] Full end-to-end test on production: register, login, book with
      a Stripe test card, admin panel, and live seat updates.
- [ ] Retain a verified backup and a defined observation window. Shut
      down Render + Vercel only after acceptance and recovery checks pass.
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
