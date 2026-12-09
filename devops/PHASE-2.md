# Phase 2: one local stack with Compose

Current status, 9 December 2026: local runtime acceptance checked; Phase 2
[PR #3](https://github.com/tsaha02/showtime/pull/3) review is next.
Compose 5.8.1 is learner-reported. Keep the existing
phase-2-compose branch; the commands below document the workflow, not a
request to repeat the completed setup.

## The picture

```text
Browser: localhost ──────────┐
Browser: admin.localhost ────┤
                            v
                       Gateway :80
                       /        \
               website files   /api and /socket.io
                 web/admin          API
                                    / \
                              PostgreSQL Redis
                                  |
                              data volume

Startup: Postgres ready → migrate tables → API ready → websites/gateway
```

The gateway is one entry point. It sends website requests to web or admin
based on the hostname; API and Socket.IO requests go directly to api:4000.
The existing frontend Nginx instances still serve the compiled React files.
Postgres/Redis/API/frontend ports are not published to the Mac by this stack.

This is a dedicated local lesson. Project/network/data volumes use the
showtime-phase2 namespace. Phase 1 containers and their database volume are
left alone. No existing Render/GCP settings are used. Keep Vercel/Render
running until the plan's verified cutover.

## Setup, then validate (learner runs)

From the repo root:

```sh
node devops/scripts/prepare-phase2-env.cjs
docker compose config --quiet
```

The helper creates four files in ignored devops/local/phase2 with mode 600.
It prints no secret values. Existing complete settings are kept; partial
settings produce an error rather than being overwritten. It starts nothing.
Do not paste those files, raw Compose configuration or container environments.
The quiet config check should complete without output or errors.

## Build and start (after configuration passes)

```sh
docker compose up --build -d
docker compose ps -a
```

Expected: postgres and redis ready; migrate exits 0; api/web/admin/gateway
start. Verify actual results before proceeding. A running container alone
does not prove a working app. If port 80 is busy, diagnose that condition;
do not delete unrelated containers or services.

Migration uses the checked-in history with Prisma migrate deploy. It does
not reset or seed. The app role owns only the lab DB and has no superuser,
createdb or createrole privilege. The init SQL runs only on an empty
Postgres data directory; TCP readiness avoids its temporary init server.

### Recovery of the observed first-run permission error

Learner logs showed CREATE DATABASE followed by the mounted shell script
failing with /bin/bash: bad interpreter: Permission denied (exit 126).
The mount is now public init-phase2-postgres.sql, read by psql rather than
executed as a shell file. It obtains the password from the container's
existing environment and guards the lab database/user. No private files
or database volumes need to be regenerated/deleted.

Because the old attempt already initialized PGDATA, PostgreSQL will skip
automatic first-run scripts on restart. Recover the missing role explicitly:

```sh
docker compose up -d --wait postgres
docker compose exec -T postgres psql -X -U postgres -d showtime_phase2 -v ON_ERROR_STOP=1 -f /docker-entrypoint-initdb.d/01-app-role.sql
```

Expected: postgres healthy, then successful transaction ending COMMIT.
An existing app-role password is kept unchanged; role permissions/database
ownership are set to the intended local configuration. No app records or
tables are deleted. Once confirmed, resume docker compose up -d and check
migrate exit 0 before continuing. The learner performed this recovery and
supplied successful startup output; it is historical troubleshooting, not
an outstanding action.

The API uses NODE_ENV=development in this local HTTP lab for Lax/non-Secure
cookies. It still runs compiled Node code with runtime dependencies. The
image's default production behavior for deployed HTTPS environments is
unchanged. No third-party payment/email credentials are configured here.

## Add demo data once, explicitly

After the migration succeeds:

```sh
docker compose --profile tools run --rm seed
```

This job requires the exact dedicated local DB hostname/name/user and an
explicit lab marker. It adds two accounts, a demo movie, one screen with
18 seats and seven future evening shows in Kolkata. It uses generated
private passwords. It never calls the existing destructive seed script or
an external movie API, and never deletes/resets app data. It runs in a
transaction; a repeated call preserves the existing fixture and bookings.
If unrelated app records already exist, it refuses to seed.

Read demo-login.txt privately using Finder/editor if needed; do not share
its contents. Accounts exist only after the seed job succeeds.

## Browser checks and phase acceptance

- Customer: http://localhost
- Admin: http://admin.localhost
- Select Kolkata and a future demo show; localhost registration/demo login,
  admin access and cookies must be tested in the browser.
- In two separate browser sessions, verify seat holds reach the other tab,
  conflicting holds are rejected, and mock-payment booking completes with
  a durable booking record. No real payment is claimed.
- Check startup failure behavior, migration completion, persistent data and
  safe restart without automatic re-seeding. Do not use down -v or prune.

If admin.localhost does not resolve in the learner's browser, diagnose local
resolution before changing app routing. For terminal checks, curl --resolve
can select 127.0.0.1 without editing the hosts file.

## Results recorded at the Phase 2 boundary

- Learner supplied successful startup output after SQL recovery: migration
  exited 0 and API/Postgres/Redis were healthy. Assistant later independently
  checked gateway/API/Postgres/Redis healthy and all three Nginx configurations
  with nginx -t. Quiet Compose configuration validation also passed.
- Learner confirmed demo customer/admin login, displayed data and two-session
  seat hold/release checks. Assistant directly observed guest mock booking
  SHOW-M8QAR6 for A1, then A1 booked/disabled in an already-open second session
  without a manual refresh. This was a local simulated payment.
- Find Booking and persistence after restart are learner-confirmed. Exact
  restart commands/logs were not supplied; container recreation, backup restore
  and logged-in My Bookings were not independently tested here. Guest checkout
  was chosen, and the learner asked to stop further lookup testing.
- Assistant repeated the opt-in seed. It reported existing data kept unchanged;
  before/after counts remained two users, one movie, seven shows, one booking
  and one booked-seat record. Migration completed successfully again.
- The replacement offline map now includes the actual Phase 2 gateway,
  startup/migration, API/database/Redis connections, booking and restart flow.
  Earlier phases remain historical snapshots; phases 3–13 remain planned.

Private files remain ignored and unread by the assistant. No data reset,
volume deletion, real payment, cloud deployment or full learning mastery is
claimed. Keep the local fixture for the next phase; preserve Vercel/Render.
Next: review the Phase 2 PR, merge through the agreed GitHub workflow, then
start Phase 3 CI on a separate branch after main is synced.
