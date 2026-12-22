# Phase 5 isolated backend data setup

Prepared files, not proof of deployment. Customer/admin stay on Vercel.

- `prepare-host.sh`: learner runs with sudo on Ubuntu VM, supplying existing
  private API reference on stdin. Installs public files to `/opt/showtime-phase5`
  and generates four private env files there. It preserves existing credentials,
  refuses partial settings, and validates Compose without starting services.
  Use `--existing` to refresh public files/add demo credentials after initial
  preparation, without needing the private API reference again. Existing
  DB/Redis/JWT/demo passwords and pinned image settings are preserved.
- `compose.yaml`: separate Phase 5 project/volumes, internal data network,
  authenticated Redis, non-superuser Postgres app role and explicit migration
  profile. Data has no published ports; API's application profile publishes
  only 127.0.0.1:4000. Log sizes are bounded.
- `init-postgres.sql`: guarded first-volume initialization, no delete/reset.
- `seed.cjs`: explicit tools-profile job, mounted read-only into the already
  verified tools image. Dedicated target/opt-in/password guards, transaction
  and advisory lock. Requires all app tables empty unless its existing fixture
  marker/accounts match; repeated runs preserve bookings/passwords/schedules.
  Fictional offline posters/catalog, 3 cities/6 screens/144 seats, 3 bookable
  movies plus one upcoming title, 2 events, future sessions, 3 eligible past
  reviews, 4 sample bookings, wallet ledger, coupons and food. These synthetic
  bookings are not end-to-end acceptance. Does not claim provider/AI/payment/
  email/push integration. Demo credentials are root-only in private/demo.env;
  do not share them. Schedules are anchored to initial seed date; use admin
  scheduling after they expire, not a reset to recover availability.
- `start-data.sh`: learner runs with sudo after preparation. Pulls official
  data images, resolves/verifies linux/amd64 digests and pins them in the
  existing private Compose env without rotating credentials. Starts only
  Postgres/Redis, waits for health, then checks restricted app login/ownership
  and positive/negative Redis authentication. No migration/seed. Safe receipt
  at `/opt/showtime-phase5/data-verification.json`; raw diagnostics stay in the
  root-only private directory. It preserves data on failure. Image/runtime
  capacity, recovery and current data-image vulnerability audit remain separate.
- `start-api.sh`: refreshes public Compose file and starts only the existing
  reviewed API image on loopback. Verifies identity/non-root/health/port binding,
  seeded catalog/session/seat-map reads, restart/OOM flags and a memory snapshot.
  Does not expose a public API, change Nginx/Vercel, reseed, migrate or resize.
  Safe receipt at `/opt/showtime-phase5/api-verification.json`; diagnostics
  root-only. This is startup/read evidence, not a load, recovery or browser pass.
- `prepare-http.py`: learner supplies full DuckDNS hostname on stdin privately.
  Checks A record against VM metadata external IPv4 and rejects stale AAAA,
  prepares only an HTTP certificate-challenge path, validates/reloads Nginx and
  probes locally. Other paths return 404; no public API proxy or certificate
  issuance. Private hostname file stays on VM; unrelated Nginx sites preserved.
  Existing HTTPS config is not downgraded. External Mac probe is a separate gate.
- `issue-certificate.py --accept-terms`: learner explicitly accepts Let's Encrypt
  Subscriber Agreement by this flag, then requests/reuses a webroot certificate.
  Reads saved hostname privately, rechecks current IPv4/DNS, uses certonly without
  editing Nginx, verifies certificate SAN and at least 24h remaining validity.
  No email value requested in chat; older clients' no-email flag used only when
  supported. Safe certificate receipt records expiry, not hostname/key material.
  TLS activation, renewal testing and monitoring are separate unfinished gates.
- `activate-https.py`: validates saved certificate SAN/expiry, loopback API and
  dedicated Nginx site before TLS activation. Preserves API URI prefixes, supports
  upgrade headers, redirects HTTP except challenge path, checks trusted local
  TLS/DB-backed catalog and Socket.IO polling handshake, prepares reload hook.
  Restores previous site on failed activation/read checks. Does not bypass TLS
  verification. External HTTPS, actual WebSocket/live delivery, renewal/timer,
  dynamic DNS restart path and Vercel/browser acceptance remain separate gates.
- `duckdns-update.py install`: learner supplies token on stdin through IAP;
  validates provider/DNS before retaining it root-only. Installs boot updater,
  five-minute timer, and orders Certbot after DNS and Nginx. No token in unit
  arguments, logs, receipts or Git; different existing token refuses silent
  rotation. `update` runs from saved secret. Timer operates only on running VM;
  actual stop/start, data persistence and external HTTPS must still be tested.
- `restart-check.py baseline`: saves root-only table counts/functional checksums,
  current service image identities and boot marker; writes a dedicated 24-hour
  Redis probe. Installs itself under /opt for use after /tmp is cleared. Does
  not overwrite an existing baseline or stop any services. `verify` requires a
  different boot, unchanged 21-table data/images, persisted Redis marker, healthy
  services/timers, successful DNS update in current boot and trusted local HTTPS.
  Reports whether external IPv4 actually changed; same reassigned address does
  not prove rotation. External Mac HTTPS proof and backup/restore remain separate.
  `diagnose` reads age/TTL/status without changing app data. `rearm-expired`
  requires expired/missing old probe, changed boot and unchanged DB/images;
  archives old evidence and arms a new 24-hour test marker/baseline. Another
  real restart remains required. Legacy baseline windows default to one hour.

No private settings belong in Git, chat, screenshots or Docker build context.
Root-only settings on VM contain fresh random credentials; keep them for
subsequent starts. Do not regenerate them to troubleshoot a connection error.

The 192 MiB Postgres / 96 MiB Redis / 256 MiB migration limits are starting
constraints for this small demo, not a measured capacity pass. Redis refuses
additional writes at its limit instead of evicting booking locks arbitrarily.
Measure host/service memory and failure behaviour before public acceptance.

Initial Postgres/Redis settings use official version tags; start-data.sh pins
observed image digests and records them. Review actual receipt before treating
runtime as independently verified. Preparing settings does not pull images.
API/tools references use the reviewed publication digests; the API's historical
scan does not imply an ongoing current vulnerability audit.
Private credentials backup, data restore, fixture, API/HTTPS, Vercel integration,
provider configuration and demo stop/start/cost checks remain pending.
