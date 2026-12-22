# Phase 5: ShowTime on one cloud VM

Latest checkpoint, 22 December: learner reports GCP backend/data, HTTPS,
restart/persistence and both Vercel frontend login/refresh/logout plus booking
visibility working. Remaining acceptance below is not completed. Learner chose
to defer checks, commit/push this implementation checkpoint, then build full
customer/admin mobile before resuming Phase 5 acceptance and Phase 6-13. First
deferred check is live seat hold/release across independent browser sessions;
actual WebSocket transport, permissions/providers, current image audit,
backup/recovery, capacity and cost remain open. Retain old deployments until
their separate retirement/recovery decision. No cloud changes by assistant.

Checkpoint: 11 December 2026. Branch `devops/phase-5-vm` verified at merged
main `fef20bf`. Main CI 48387034144 passed all three jobs. Custom VPC creation
is screenshot-evidenced; IAM/firewall/form settings and VM Create are learner-
confirmed. Ubuntu shell login is screenshot-verified after guided IAP SSH;
hardware/OS version/scheduling and cloud app runtime remain unverified.
Assistant has performed no cloud mutations. Phase-end guide edits
are carried onto this branch; implementation/deployment files remain to prepare.

## পুরো flow

তিনটা app image Google-এর private store-এ আছে। Latest decision অনুযায়ী
customer/admin frontend Vercel-এই থাকবে। VM মানে rented Linux computer;
এই VM-এ API + PostgreSQL + Redis চালাব। Existing frontend images learning
artifacts হিসেবে থাকছে, VM-এ duplicate frontend deploy করার দরকার নেই।

## Cost priority: learner decision, 10 December

এটা negligible-traffic practice app, boss-কে demo দেখানোর জন্য। Minimum
recurring cost priority। Learner chose a **US Free Tier region**. আগের
Mumbai/e2-medium/4 GB/Balanced/permanent-static-IP proposal superseded।
শুধু দরকারি demo services চালাব; expensive later learning labs একসাথে
permanently running রাখব না। সব phases ও practical checks থাকছে।

Read-only local `docker stats` snapshot: API 79.35 MiB, PostgreSQL 43.55,
Redis 10.34, web 7.934, admin 7.652, gateway 8.742: **157.568 MiB total idle**.
This excludes the Linux/Docker host and peak migration/startup/booking load;
Mac ARM lab is not the future amd64 VM. It supports trying a smaller VM,
not a guarantee that 1 GB will run every check reliably.

```text
Customer/admin opens existing Vercel website
  -> HTTPS API request (direct or tested same-origin HTTP proxy)
  -> GCP VM Nginx -> /api/... -> API -> PostgreSQL + Redis
Browser Socket.IO -> verified secure backend Socket.IO connection
Future full React Native customer/admin app -> same HTTPS business API
Private Artifact Registry -> VM pulls verified API runtime image
One-off tools image -> migrations, then guarded demo seed -> database
```

Example: customer A1 book করে। Website API-কে request দেয়; API hold/booking
rules check করে PostgreSQL-এ record রাখে। VM reboot-এর পর ওই demo booking
থাকার check করব। এটা proposed flow, এখনও cloud-এ run করা হয়নি।

## Interview insertion point: revised order, 10 December

Learner wants the cloud backend working before starting the new Android
React Native app, and confirmed **fresh demo data is acceptable**. Learner
reports old Render PostgreSQL status "Expired / Suspended"; earlier actual
public API requests returned health 200 but bookable catalog 500. Exact root
cause is not verified; no old-cloud credentials/configuration inspected.

Agreed order: Phase 0-4 merged -> **Phase 5 + Vercel integration/acceptance**
-> full Android customer + admin -> resume Phase 6-13. The earlier 4-5 hour
customer-MVP scope is superseded; see ../MOBILE_PLAN.md. Keep all five
milestones below. API/DB/Redis
run together on this VM; Cloud SQL and GKE are later learning, not prerequisites
for a working phone-accessible demo backend.

Mobile readiness needs more than /health: real movie/show/seat data, holds,
guest booking/find-booking, authenticated-session checks, live seat updates,
public HTTPS, reboot persistence and 1 GB capacity/recovery checks. Rehearse
the actual demo data and endpoint; keep real payment/email integrations off.

Use new guarded Phase 5 fixtures, not a claimed Render migration or a reset
of existing local data. Future Phase 6 can practise export/restore using a copy
of this verified demo database. Original Render data is not required for this
interview, but deleting old services/data is a separate explicit cleanup step
after acceptance and retention/recovery review. No teardown now; replacing
the existing frontend deployment is not required just to enable mobile API use.

Tonight's target is GCP-backed customer AND admin working through Vercel,
with the completion gate below. Timing depends on access, builds, small-VM
capacity, TLS, browser sessions and integration dependencies. Full mobile is
a separate work block after acceptance; a full day is acceptable to learner,
but neither one-day full parity nor tonight's completion is guaranteed.
Do not omit checks or features to meet a clock. Local backend remains a
possible interview fallback if cloud setup blocks; it is not cloud completion.

## Five milestones

| # | কী করব | Success evidence | Current status |
|---|---|---|---|
| 1 | VM, disk, access, cost ও data plan | US eligibility/allowances/quote checked; smallest candidate and restart costs agreed | Free Trial/first VM/30 GB Standard/USD 6.11 quote and INR 200 alerts learner-confirmed; final runtime-limit/review pending |
| 2 | Network, program identity, VM ও login | Scoped firewall, repository Reader, OS Login/IAP access, VM size/disk checks | VPC and successful Ubuntu shell screenshots verified; scoped IAM/rules learner-confirmed; hardware/scheduling/registry readback pending |
| 3 | Docker Compose-এ isolated backend | Exact API runtime ID, migrations exit 0, guarded feature-ready demo seed, DB/Redis health/private ports | Files/jobs not prepared or executed |
| 4 | HTTPS API + Vercel integration | Both frontend configurations/redeploys, secure sessions, CORS/proxy and Socket.IO, certificate renewal dry run | Not executed |
| 5 | Full backend acceptance, operations ও recovery | Customer/admin feature baseline checked, persistence/capacity, tracing/fault-fix/uptime, recovery/cost inventory | Not executed |

## Tonight's completion gate

- [ ] GCP API uses new isolated Postgres/Redis with correct migrations,
      feature-ready guarded demo fixtures and verified startup/health.
- [ ] Existing Vercel customer and admin deployments target the GCP backend;
      UI stays hosted on Vercel. Required URL/config/proxy changes are prepared
      and learner applies console settings/redeploys. Correct build values verified.
- [ ] Customer and admin login, refresh/logout, permissions and session
      separation pass through actual Vercel origins; guest/session seat holds
      work. Test browser cookie restrictions; do not simply assume new URLs fix auth.
- [ ] Actual customer/admin feature baseline is inventoried and its backend
      operations pass: catalog/events/shows/seats, booking/cancellation/lookup,
      and supported extras/management/analytics. Use MOBILE_PLAN.md's inventory;
      classify configured third-party features and surface missing dependencies.
      Do not label an unconfigured provider response as a working feature.
- [ ] Socket.IO updates work across independent real client sessions; HTTPS,
      API paths, actual browser requests and supported file/media routes pass.
- [ ] Restart/persistence, memory/OOM/latency on 1 GB, backup/recovery evidence,
      request tracing, controlled fault/fix, uptime and idle-stop/cost checks pass.
- [ ] Record exact deployment/image/config versions, tested vs blocked features,
      recovery boundary and the mobile pause/resume point. Phase PR/checks
      reviewed; retain Vercel, defer any Render teardown until acceptance review.

Only after all required items have evidence say: **আজকের রাতের backend target
complete হয়েছে।** If blocked, report what remains instead. Next work block is
full native customer/admin parity, then DevOps Phase 6 resumes. No completion
is claimed by this plan; all deployment checks are still pending.

## Vercel settings and endpoint reuse

No new mobile-specific copy of every API is needed. Keep current routes and
business rules. Browser configuration candidates (placeholders only):

| App | Setting | Direct-API candidate |
|---|---|---|
| Customer web | VITE_API_URL | https://YOUR_API_HOST/api |
| Customer web | VITE_SOCKET_URL | https://YOUR_API_HOST |
| Admin web | VITE_API_URL | https://YOUR_API_HOST/api/admin |
| API server | WEB_ORIGIN / ADMIN_ORIGIN | Exact existing Vercel customer/admin origins |

Vite values are compiled at build time; Vercel env changes require a new
deployment. Backend CORS/Socket.IO must allow the exact origins, and secure
cookie/session behaviour must be tested. Different-site cookies may be blocked
by browser policy even with SameSite=None/Secure. If needed, prepare/test an
HTTP same-origin Vercel rewrite/proxy retaining paths/cookies with no caching
of authenticated responses. Test WebSocket transport separately; do not
assume an HTTP proxy handles it or weaken authentication to bypass the issue.

Ephemeral IP changes affect both frontends' configured API/socket targets.
Before demo cutover, choose/test a stable-hostname update workflow or explicitly
price a short static-IP demo window. No surprise permanent address charge.
Native-specific auth/push/payment/location/ticket adapters are future mobile
tasks; any small API extension needs its own tests, not a business-rule rewrite.

[Vercel env/redeploy](https://vercel.com/docs/environment-variables),
[rewrites](https://vercel.com/docs/routing/rewrites),
[browser cookies](https://developer.mozilla.org/en-US/docs/Web/Privacy/Guides/Third-party_cookies).

## RAM আর disk: দুটো আলাদা জিনিস

- **RAM** হলো চলতি কাজের memory। API/DB চলতে এটা লাগে; normal reboot-এ
  আগের memory থাকে না। 30 GB disk দিলেও 1 GB RAM 4 GB হয়ে যায় না।
- **Boot disk**-এ Linux, Docker images ও এই lab-এর database-volume files
  থাকবে। Booking database-এ commit হওয়ার পরে তার durable files disk-এ যায়।
  Persistent Disk normal stop/start-এ থাকে; disk delete করলে data হারায়।
- **GB size** মানে কতটা জায়গা; **performance** মানে কত দ্রুত read/write হয়।
  Disk type, disk size ও VM limits একসাথে performance ঠিক করে।

| Disk | Simple explanation | ShowTime example |
|---|---|---|
| Standard (`pd-standard`) | HDD; sequential file work-এর জন্য useful, small random database work-এ slower হতে পারে | বড় archive files রাখা |
| Balanced (`pd-balanced`) | SSD-based, general-purpose balance; paid outside the Standard disk allowance | Only reconsider after a measured disk problem |
| SSD (`pd-ssd`) | Higher-performance SSD tier, usually higher storage price | Heavier database load থাকলে evaluate করব |

Balanced-ও SSD ব্যবহার করে; menu-র “SSD persistent disk” আলাদা performance
tier। এটা “Balanced-এ SSD নেই” বোঝায় না। [Disk types](https://docs.cloud.google.com/compute/docs/disks/persistent-disks),
[performance limits](https://docs.cloud.google.com/compute/docs/disks/performance).

## Minimum-cost starting candidate, subject to eligibility/capacity checks

| Setting | Proposal | Reason |
|---|---|---|
| Name | `showtime-phase5-vm` | Lab resource আলাদা চিনব |
| Location | Iowa `us-central1`, proposed zone `us-central1-a` | Learner chose US; eligible Free Tier region, subject to quota/allowance |
| Machine | Regular E2 shared-core `e2-micro`, 1 GB RAM | Smallest Free Tier candidate; verify actual app before manager demo |
| CPU meaning | 2 visible vCPUs, 0.25 total sustained vCPU-equivalent | Shared CPU with short bursts; two dedicated cores নয় |
| OS | Ubuntu 24.04 LTS, x86/amd64, standard non-Pro image | Existing linux/amd64 app images; host Nginx/Docker install |
| Boot disk | 30 GB Standard Persistent Disk (`pd-standard`) | Fits the listed Standard disk allowance if available; monitor space/performance |
| Provisioning | Regular/on-demand, no commitment | Predictable lab session; no Spot interruption in this lesson |
| Maximum run duration | 6 hours, termination action Stop | Learner confirms Standard provisioning/By hours = 6 under Machine configuration; ensure Stop before Create, then verify saved config and actual behaviour |
| Public address | Ephemeral IPv4 during setup/demo sessions | Released on stop; no permanent reserved address by default |
| Network service tier | Standard, us-central1 | Learner confirmed form selection; use tier-specific transfer pricing, not assumed Premium allowances |
| Authentication | OS Login + IAP SSH; dedicated VM service account | Human login separate from image-pull identity |

Current CLI defaults were historically Mumbai; future VM commands must use
the explicit US zone. Registry addresses still use Mumbai. Do not silently
change both services' locations or claim CLI defaults already changed.

VM-এ app build/Trivy scan করব না; prebuilt scanned images pull করব। Run the
one-off migration before long-running app startup, cap log growth, and evaluate
a small swap file only as startup headroom (slow disk-backed memory, not RAM).
Before manager demo, check migration/seed, HTTPS login/booking/live updates,
restart/persistence, peak host/container memory, OOM/restarts, swap and disk
pressure. **1 GB is a candidate, not a passed capacity test.** If it fails,
review the evidence and price of `e2-small` (2 GB) for demo hours before
resizing; do not silently upgrade or suppress checks. [E2 CPU/RAM](https://docs.cloud.google.com/compute/docs/general-purpose-machines#e2_shared-core),
[Ubuntu creation guide](https://docs.cloud.google.com/compute/docs/create-linux-vm-instance).

## Access ও data boundaries

- Plan a dedicated lab VPC/subnet; choose a non-overlapping private range
  after the learner checks existing networks privately. No network exists
  merely because it is listed here. Subnet and ephemeral VM IP belong in
  us-central1. No Cloud NAT or managed load balancer planned.
- **Firewall** মানে কোন connection ঢুকতে পারবে তার rule। Target this lab
  VM only. Allow public TCP 80/443 for HTTPS/ACME; TCP 22 only from IAP's
  `35.235.240.0/20`, plus required human IAM/OS Login permissions. No public
  SSH-all-users rule, PostgreSQL/Redis port or app-container port.
- **Service account** VM-এর program identity। Give it repository-level
  Artifact Registry Reader only for `showtime`; use attached identity and
  supported credential helper, no downloaded JSON key or human login on VM.
- Host Nginx will do the API gateway routing and HTTPS. API host port binds
  loopback only; DB/Redis stay on Compose's private network. No web/admin
  frontend containers run on this VM under the agreed hybrid layout.
  Preserve full API paths and WebSocket forwarding. Actual config is not written yet.
- New Compose project, `showtime_phase5` database/app role, new random private
  passwords/JWT and guarded demo-only seed. Do not copy Phase 2 private env,
  Docker volumes, customer records or Render production credentials.
- Production cookie/origin settings use the exact Vercel origins and HTTPS API.
  Preserve working features and audit external integration requirements;
  missing provider setup is a tracked blocker, not a silently omitted feature.
  No real charges or unsolicited emails; learner handles required private/test
  provider configuration. Never stage private IDs, passwords or secret keys.
- API runtime image lacks migration CLI/schema/seed tools. Prepare a separate
  linux/amd64 tooling image with the same source, scan/publish it, then run
  migrations before API startup. Phase 2's seed refuses a Phase 5 database;
  prepare a new guarded seed instead of weakening those existing guards.

[IAP access](https://docs.cloud.google.com/iap/docs/using-tcp-forwarding),
[repository roles](https://docs.cloud.google.com/artifact-registry/docs/access-control).

## Cost, retention ও recovery

Learner's 11 December budget: maximum INR 500/month out of pocket, preferably
INR 200-300 or less, including taxes, storage and other retained resources.
Compare recurring cost without trial credits; do not promise this as a hard
technical cap. Prefer demo-only runtime and verified teardown if it cannot
fit. Learner confirmed revising the earlier INR 10,000 budget to INR 200/month,
with 50/90/100 percent actual/email alerts, Promotions excluded and Free tier
included. No independent settings audit or hard cap; shutdown automation has
not been executed here.

The standard USD 300 Welcome credit expires 90 days after trial signup even
if unused; upgrading does not extend it. An unupgraded Free Trial account
stops resources when time or credit runs out; a Paid account can incur charges
outside remaining credits/Free Tier. Check actual account type and expiry
privately in Billing Overview; do not assume the learner has upgraded or ask
for identifiers. Free Tier is separate, with monthly shared limits and terms.

Google lists one eligible regular e2-micro VM-month across us-central1,
us-east1/us-west1, plus 30 GB-months Standard disk and limited North America
outbound transfer. Allowances are shared/account-limited; privately check
existing usage/eligibility. Mumbai compute and Balanced disk are not covered
by those specific allowances. Do not promise a zero bill or treat trial credit
as Free Tier proof. [Current Free Tier terms](https://docs.cloud.google.com/free/docs/free-cloud-features#compute).

| Cost component | Minimum-cost policy |
|---|---|
| VM + disk | Eligible US e2-micro + up to 30 GB Standard within remaining allowances; otherwise review gross price first |
| Public IPv4 | Running/demo hours only; stop when not needed, ephemeral address releases |
| Registry | Keep existing verified Mumbai images; inspect actual storage before any retention changes |
| Image pulls | Mumbai -> US can cost cross-continent transfer; preserve cached layers and avoid repeated pulls/rebuilds |
| Other services | No paid load balancer, NAT, Cloud SQL, GKE worker fleet or paid registry scanner for this VM demo |

The default-region VM quote can still show list price before free allowances.
Review both the gross quote and billing-account allowance, with no IDs shared.
No current net bill or exact total is verified.

- Current listed standard-VM IPv4 rate: USD 0.005/hour in use. Illustration:
  20 demo hours = USD 0.10 gross before applicable allowances/tax, not USD
  3.65 for a continuously assigned 730-hour address. An attached static IP
  still bills while VM is stopped; unassociated reserved IP has a higher rate.
- Ephemeral IP can change after stop/start. The IP-based nip.io hostname,
  origins and TLS certificate then need attention. Before HTTPS deployment,
  prepare and test the restart/hostname/certificate workflow and ACME limits;
  warm/rehearse before the boss demo. If stable IP is necessary, explicitly
  price a short demo-window reservation and release it when no longer needed.
  Never promise a permanently stable public URL with zero idle IPv4 charges.
- Existing Mumbai registry stays unchanged; no duplicate US repository now.
  Listed cross-continent transfer is USD 0.08/GiB; actual transfer depends on
  missing layers. Listed storage is about USD 0.10/GiB-month above the shared
  first 0.5 GiB. Hypothetical 3 GiB stored all month is USD 0.25 for storage;
  it is not an observed inventory. [Registry pricing](https://cloud.google.com/artifact-registry/pricing).
- Stopping this ordinary on-demand VM stops VM usage charges, but retained
  disks/static IP keep billing. Deleting a VM can delete its boot disk if
  auto-delete is set; independently retained disks/IP/snapshots still need review.
- Retain the demo disk during persistence/recovery checks. Before destructive
  cleanup, retain required evidence and verify backup/restore in an isolated
  destination. Never claim a snapshot or Docker volume is a tested backup.
- Configure an end-of-session stop/maximum-runtime backstop and verify it;
  runtime automation files are not yet prepared. Stop after tests/demo, and
  rehearse boot readiness before presentations. Retain required demo data.
- Review real usage after reporting catches up. Existing alerts-only budget
  is a notification, not a spending cap. Keep a named resource inventory,
  stop idle compute, and deliberately release/delete only unused lab resources.
- This is a demo, not production HA. Live Render data migration/restore and
  Cloud SQL learning are Phase 6. Keep later Cloud SQL/GKE learning sessions
  time-bounded and clean up unused resources after checks. Phase 13's final
  hosting choice must be reviewed against minimum ongoing cost; do not assume
  all learned services stay online. Vercel frontends remain; Render backend
  retirement requires verified replacement/retention/recovery checks.

[IP prices](https://cloud.google.com/vpc/network-pricing#ipaddress),
[stopped VM billing](https://docs.cloud.google.com/compute/docs/reference/rest/v1/instances/stop),
[disk pricing](https://cloud.google.com/compute/disks-image-pricing).

## Exact next learner action

Ubuntu shell login on the intended VM is screenshot-verified after guided IAP
SSH; do not recreate the VM or repeat login. In the open shell check OS version,
architecture, memory and root-disk size, then admin privilege, saved stop
scheduling and registry identity before app installation. Do not request raw
account configuration, private IDs, email, IP or credentials. Budget and hardware
suitability remain distinct from credits/quote; app/backup/capacity checks remain.
