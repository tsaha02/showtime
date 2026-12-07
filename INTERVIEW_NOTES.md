# Interview Notes

This document is written for one purpose: so you (the author) can explain
every significant decision in this project without hesitation in an
interview. It's organized by topic, each with the decision, the
alternative(s) considered, and why the alternative lost.

---

**DevOps status:** the current deployment is Vercel + Render. The
[DevOps roadmap](devops/README.md) describes future work; use the
[journal](devops/JOURNAL.md) and merged PRs as evidence before claiming
Docker, GKE, Terraform, or CI/CD experience from this project.

## 1. Project overview (30-second version)

ShowTime is a scoped-down movie ticket booking platform: browse movies and
showtimes, watch a seat map update live as other people select seats, hold
and book seats (solo or in a group), check out as a guest or a logged-in
user, rate movies afterward. Built specifically to get hands-on, portfolio-
grade experience with Redux Toolkit, Material-UI, Redis, Socket.io, and a
Turborepo monorepo — layered onto React/Node/Express/Postgres skills
already held professionally. The one piece of real engineering depth in
the project (as opposed to breadth-of-tools exposure) is the seat-booking
concurrency design — see section 4.

---

## 2. Why each major technology was chosen

### Plain React (Vite) instead of Next.js

The explicit goal of this project was hands-on Redux Toolkit experience.
Next.js's App Router pushes you toward server components and server
actions for data-fetching/mutation, which actively compete with
client-side Redux for the same job — you'd end up either fighting the
framework or barely using Redux at all. A plain React + Vite SPA has no
opinion about data-fetching, so Redux Toolkit (plus RTK Query) gets to be
the actual answer to "how does data get into components," not a second
system bolted on next to server components. This is also a genuine
architectural difference worth being able to articulate: a different
project already uses Next.js (with its middleware/Edge-runtime-constrained
JWT handling); this project is a plain Express API consumed by a
plain SPA, with no edge runtime constraints on the JWT/cookie logic at
all — auth middleware is ordinary Express middleware, nothing special.

### Redux Toolkit — RTK Query for server data, hand-written slices for booking-flow state

Two different kinds of state in this app want two different tools:

- **Server state** (movies, shows, ratings, booking history) is a cache of
  something the API owns. RTK Query's job is exactly this — request
  dedication, cache invalidation by tag, loading/error states — and
  writing that by hand with plain thunks would just be reimplementing RTK
  Query, worse.
- **The booking flow's client-only state** (which seats *this* browser
  tab currently holds, the countdown, the cart) isn't a cache of server
  state — it's genuinely client-side, event-driven (seat hold results
  from the REST call, live updates from Socket.io) state machine logic.
  That's a hand-written slice with explicit actions
  (`seatHeldLocally`, `applySeatHeldEvent`, `applySeatBookedEvent`, ...)
  specifically because an interviewer asking "walk me through this slice"
  should get a clear, explicit answer, not "RTK Query's cache does
  something." This is also just a more honest demonstration of Redux
  Toolkit fundamentals (actions, reducers, `createSlice`) than an app that
  used RTK Query for everything.

### Material-UI (MUI)

Chosen because it's a widely-used component library the author hadn't
used professionally before, and it forces real component-composition
decisions (the seat-map grid isn't a native MUI component — it's built
from `Box`/`Button`/`Tooltip` primitives) rather than just wiring up
prebuilt widgets.

### Redis — three distinct jobs, not one

Redis does three unrelated things in this system, and it's worth being
able to name why each needs *this* tool specifically rather than "Redis is
fast":

1. **Seat holds** — `SET NX EX` gives atomic acquire-with-TTL as a single
   command. No polling, no cleanup job for abandoned holds.
2. **Socket.io's Redis adapter** — pub/sub is what lets `io.to(room).emit`
   reach sockets connected to a *different* API process. This is the one
   that's "for later" (see below) rather than load-bearing at the current
   single-instance scale, and it's worth being upfront about that
   distinction rather than overselling it.
3. **Read-path caching** (e.g. a show's seat-availability summary) — the
   most conventional Redis use case, included so the codebase isn't
   pretending Redis is *only* useful for locks and pub/sub.

### Socket.io + the Redis adapter

See README's "Why Socket.io + the Redis adapter specifically" — the short
version: rooms scoped per `showId` are exactly what a "seat map that
updates live for everyone watching this show" needs, and the Redis
adapter is the one thing standing between "works on my machine with one
Node process" and "works if this ever runs behind a load balancer."

### Prisma (vs raw `pg` + hand-written SQL)

Both were genuinely viable for the transactional core — `prisma.$transaction`
and a raw `BEGIN; ...; COMMIT;` block are equally explicit about what's
happening. Prisma won for the *rest* of the codebase: the admin CRUD
routes (movies, theatres, screens, shows, pricing) are numerous and
would be meaningfully more verbose as hand-written SQL, and Prisma's
generated types remove an entire category of "does this column exist"
bugs across ~15 models. The one real cost: Prisma's schema language has no
partial/filtered unique index, which shaped the seat-release-on-
cancellation design (see section 4) — a real, worth-mentioning trade-off,
not a hidden one.

### Turborepo + npm workspaces

Chosen over a from-scratch monorepo (manual `tsconfig` path mapping, no
task runner) because the specific pain point it solves — running
`dev`/`build`/`lint` across three apps + one shared package, sensibly
parallelized and cached — is exactly the pain a monorepo tool exists for,
and it's a tool worth having hands-on exposure to. `packages/shared` is
plain TypeScript source (no build step) consumed directly by all three
apps through the workspace symlink — Vite (web/admin) and `tsx` (api) both
transform TypeScript from that resolved path directly, so there's no
"build shared, then build the app that imports it" step to get wrong
during development. `turbo build` does compile it (see `turbo.json`'s
`dependsOn: ["^build"]`) for the production build path.

### External movie data — why it's an admin-side import, not a live data source, and why it survived a provider swap for free

An early version of this project used entirely placeholder movie data
(hand-typed titles, `picsum.photos` placeholder posters). The fix isn't
"call a movie API from the customer app" — `Booking`, `BookingSeat`, and
`Rating` all have foreign keys into `Movie.id`, so the catalog has to be
something this system owns; a booking's history must never be able to
break because a third party renamed a movie or went down. Instead, it's
wired in as an **admin data-entry convenience**:
`apps/api/src/services/externalMovieService.ts` proxies a search/details
API, and an admin "Import Movie" action **upserts a local `Movie` row**
(keyed on a nullable+unique `Movie.externalId` column) with the real
title/overview/poster/runtime/genre. From that instant on it's an
ordinary local row — editable, bookable, ratable — the external source is
never consulted again for it. This is the same "external system as
input, local system as source of truth" pattern you'd use for any admin
tool ingesting from a vendor API, and it's worth naming explicitly as a
deliberate boundary, not an oversight that a real architecture review
would flag.

This project actually swapped the backing provider once (TMDB → OMDb,
when TMDB access turned out unreliable from this deployment's network) —
and it cost exactly two files (`externalMovieService.ts`'s implementation,
and the admin UI's copy). That's a direct payoff of naming the module,
route (`/api/admin/external-movies`), and column (`Movie.externalId`)
after the *role* they play rather than the vendor implementing them —
worth pointing to as a concrete example of an abstraction earning its
keep, not being added speculatively "in case we ever need it."

**Why a curated-title bulk import instead of a "trending now" feed?**
Because OMDb structurally can't do the latter — it only supports exact
lookups (by id or by title), with no discovery/trending/popular endpoint
at all (TMDB has one; that's a real, structural difference between the
two APIs, not a configuration gap). Given that constraint, the honest
options were: (a) keep the catalog small and hand-curated, (b) pay for a
discovery API, or (c) resolve a curated list of ~65 well-known real
titles through OMDb's per-title lookup. (c) was chosen because every
imported record is still genuinely real data (poster, runtime, genre,
synopsis) — only the *selection* of which titles to ask for is static,
which is an honest, bounded trade-off to state explicitly rather than a
compromise to gloss over.

**Why is there no live/dynamic source for theatres, screens, or
showtimes, the way there is for movies?** Because that data doesn't
exist as a free public API anywhere — it's the proprietary operational
data of platforms like BookMyShow and individual cinema chains. This is
a good distinction to be able to draw crisply in an interview: movie
*metadata* (title, poster, synopsis) is commodity information plenty of
free APIs expose; *which theatre is showing what, when, at what price*
is commercially sensitive business data that isn't. The theatre/screen/
show dataset in this project (`prisma/seed.ts`, spanning ten cities) is
therefore explicitly curated and admin-maintained — not a placeholder
for "should eventually be live," but a permanent characteristic of the
problem, the same way it would be for a real regional cinema operator's
own internal booking system.

### Search Movies vs Now Showing — why this had to become two pages, not one flag

The clearest sign the original single-list design was wrong: clicking a
bulk-imported real movie with no scheduled shows led nowhere, with no
explanation. The fix wasn't "add a message for that case" — it was
recognizing these are two different questions with two different data
sources: "what's in the catalog" (optionally narrowed to `bookable=true`,
i.e. has an upcoming `Show`) versus "what does a real movie database
know about any title, whether or not ShowTime has ever heard of it"
(the public `/discover` endpoints, proxying OMDb directly, entirely
independent of the local `Movie` table). Collapsing these into one
page/endpoint with a flag would have kept inviting exactly the bug that
prompted the split — a browsable result rendered as if a purchase path
existed. Two pages with two clearly different jobs made that bug
structurally harder to reintroduce, which is a better fix than adding a
guard clause to the single combined view.

### Real city data + geolocation — and the one thing that still isn't "real"

`GET /api/locations/india-cities` (a real ~4,267-city list, free public
API) and browser geolocation + reverse-geocoding solve the "make the city
picker feel real" ask directly — genuinely live, real third-party data,
cached sensibly (24h Redis TTL for the city list, since a country's
cities don't change day to day). This is intentionally a SEPARATE data
source from `GET /api/theatres/cities` (the smaller, curated list of
cities ShowTime actually operates in) — picking a real city ShowTime
doesn't serve is expected and handled honestly (a plain "not available
here yet" message), not hidden.

### Real theatre locations (OpenStreetMap) vs. real showtimes (impossible) — a line worth drawing precisely

The first pass at this project claimed theatre/show data had "no free
public source at all" — that turned out to be only half true, and it's
worth being exact about which half. **OpenStreetMap** (free, open,
`amenity=cinema` tags) genuinely does publish real cinema locations —
actual chain names (PVR, INOX, Cinépolis) and addresses, crowd-sourced
and open-licensed. The admin "Import Real Theatre" flow
(`theatreDiscoveryService.ts`) uses this: geocode a city via Nominatim to
get a bounding box (robust against naming variants like "Bangalore" vs
OSM's "Bengaluru" — matching Overpass's `area[name=...]` by exact string
is fragile, a bounding box query isn't), then query Overpass for cinema
nodes in that box. A theatre's **existence and location** can therefore
be genuinely real now.

What still has **no free source anywhere, and structurally can't**: which
movie is showing at which real theatre, when, at what price. That's the
actual proprietary product BookMyShow and cinema chains sell — no
volunteer-mapped open dataset covers it, for the same reason no one maps
a competitor's live pricing data. So `Show` rows remain admin-curated;
the "Auto-schedule Shows" bulk action is explicitly fast admin tooling
(distributes admin-picked movies across screens lacking a show), never
described as fetched or live.

Being able to state this distinction precisely — "location, yes;
schedule, no, and here's the specific reason each is true" — after
initially overstating the limitation is a better answer than either
getting it right immediately (less interesting) or continuing to
overclaim (worse). It demonstrates correcting course when a stated
constraint turns out to be wrong, which is a more valuable interview
signal than never being wrong in the first place.

### Selected city as its own persisted slice — a real bug, and why the fix is a slice, not a prop

A concrete UX bug surfaced during review: picking a city on the home page
had zero effect once you clicked into a specific movie — its shows list
showed every theatre in every city, silently ignoring the filter you'd
just set. The fix is `GET /api/movies/:id/shows?city=` on the backend
(trivial), but the more interesting decision is where the "selected
city" lives on the frontend: its own Redux slice, persisted to
`localStorage`, rather than prop-drilled or hoisted only as far up as
whatever page happens to need it next. The reasoning: "which city am I
browsing" is session-wide user context — closer to "who am I logged in
as" than to page-local UI state — so it should survive both navigation
between pages and a full page reload, the same way login state does.
Making it a page-local `useState` on the home page would have "fixed"
the immediate bug (pass it as a route param or prop) while leaving the
same class of bug latent for the next page that also needs to know the
user's city. The one non-negotiable UX rule paired with this: a
persisted default must always be visibly changeable on the page that
inherited it — otherwise "remembers your choice" reads as "trapped by
your choice."

### Forgot password — reusing the OTP mechanism, but namespaced by purpose

Password reset (`POST /api/auth/forgot-password` /
`POST /api/auth/reset-password`) reuses the exact same Redis-backed OTP
mechanism as email verification, rather than building a second, parallel
system — same 6-digit code, same 10-minute TTL, same non-revealing
`204`-either-way response. The one real change: `otpService.ts`'s key
gained a `purpose` segment (`otp:{purpose}:{userId}`, `purpose` being
`"verify-email"` or `"reset-password"`), so a user who somehow has both
an unverified email AND a forgotten password at the same time doesn't
have one flow's code accidentally satisfy or invalidate the other. This
is a small, deliberate generalization made only when a second real
caller showed up — the original `otpService.ts` was written for exactly
one purpose, and reaching for an abstraction (a `purpose` parameter)
only once there were actually two call sites needing it, not
speculatively when there was only one.

The other detail worth naming: verifying the code and setting the new
password happen as one atomic action (`resetPassword()`), not two steps
("verify code" then separately "now set password"). A design that
split those would leave a window where a successfully-verified code is
sitting around as a de facto standing credential — anyone who intercepted
or guessed it could set the password at their leisure. Collapsing them
means the code is consumed (deleted from Redis) in the same call that
uses it, with nothing left over.

### QR e-tickets — client-only, no new backend surface (mostly)

The QR code shown in the app (`qrcode.react`, rendered in `apps/web`)
encodes a plain-text ticket built entirely from fields already on
`BookingDTO` — no new API endpoint needed for the in-app display. This is
a good example of recognizing when a feature genuinely needs a backend
change (an external movie import does) versus when it's purely a
rendering concern (the in-app QR isn't). The *emailed* copy of the same
ticket DOES need a backend change — generating a QR image server-side
(the `qrcode` npm package) to attach to an email is not something the
browser can do on the server's behalf — which is exactly the distinction
worth drawing explicitly: "does this need new server logic, or can the
client compute it from data it already has" is a real design fork, not a
detail to wave past. What a *scanning* flow (theatre staff checking a
ticket in) would need instead is described in the README and left
unbuilt: encode a verification URL, not raw details, and add an admin
"scan to verify"
screen that looks the reference up server-side.

### Email OTP verification — informational, not an access gate

`User.emailVerified` and the OTP flow (`otpService.ts`, `emailService.ts`,
`POST /api/auth/verify-email`/`resend-otp`) were added because "there's
no way to verify a user's email" was a fair gap in the original design.
The scope decision worth being explicit about: verification does **not**
block login, booking, or rating in this implementation — a user is
logged in immediately at registration, verified or not. This was a
deliberate choice to keep a new, independent feature from reaching into
the booking transaction's already-carefully-scoped logic (see §4) just to
add an unrelated business rule. A production app would likely gate
*something* on verification (at minimum, maybe rating — since rating
already requires an account, "requires a *verified* account" would be a
one-line change to the eligibility check in `ratings.routes.ts`) — it's
called out here as the natural next increment, not built, because adding
it wasn't asked for and every additional gate is one more place the
concurrency-critical paths could accidentally be touched by unrelated
work.

The OTP itself lives in Redis (`emailverify:{userId}`, 10-minute TTL) —
the same `SET ... EX` self-expiring-key pattern as seat holds, reused
because it's the same underlying problem ("a short-lived value that
should clean itself up") rather than because Redis is being used
gratuitously everywhere. Emailing it is fire-and-forget: registration
succeeds whether or not the email actually sends (same non-negotiable
posture as the booking ticket email — see the QR section above and
README's "Real email delivery").

---

## 3. Database relationships (see README for the full diagram)

The one relationship worth walking through carefully: `Show` →
`ShowSeatPrice` → price is per-show-per-category, not on `Seat`. This
means the same physical seat literally has no fixed price at all — its
price only exists in the context of a specific show. This is realistic
(weekend prices differ from weekday) and it's also why `BookingSeat`
snapshots the price at booking time (`BookingSeat.price`, and again in
`Booking.seatsSnapshot`) rather than joining back to `ShowSeatPrice` when
displaying a past booking — if a show's pricing were edited after the
fact (not currently exposed in the admin UI, but there's no schema reason
it couldn't be), historical bookings must not silently change price.

---

## 4. Deep dive: race-condition handling

This is the section to spend the most interview time on. The README has
the full mechanical walkthrough; here's the "why" framing to lead with.

### The framing

"I have two layers, and they solve different problems. Redis is the UX
layer — it makes the seat map feel instant and prevents the *obvious*
race (two people clicking the same seat) before it ever reaches the
database. Postgres's unique constraint is the correctness layer — it's
what's actually true regardless of whether Redis did its job."

### What happens without the Redis lock?

Every seat selection would need to hit Postgres to check-then-reserve,
and under real concurrency a naive check-then-insert has a race window
between the SELECT and the INSERT — exactly the bug this whole design is
about avoiding. You *could* solve that with `SELECT ... FOR UPDATE` or
`SERIALIZABLE` isolation on every single seat click, but that means a row
lock (or a retry-on-serialization-failure loop) held across the entire
time a user is looking at the seat map deciding — that's a bad trade,
since most seat "holds" never become bookings. Redis's `SET NX EX` gives
near-zero-cost, non-blocking reservation for the common case (someone
picks a seat, looks at it, maybe changes their mind) and reserves
Postgres's transactional machinery for the moment that actually needs it:
confirming payment.

### What happens without the Postgres unique constraint?

Nothing stops a genuine double-booking the moment Redis is wrong about
anything: restarted (lock lost, but the *intent* to book might already be
in flight from two different requests), a TTL that raced with a slow
checkout, or (at scale) a brief partition between API instances. Without
the constraint, both requests' application code would believe they're
clear, and you'd get two `BookingSeat` rows for the same seat — an actual
sold-twice ticket. The unique constraint turns "the application believed
X" into "the database enforces X is true," which is the only place a
guarantee like this can actually live.

### Why both — the answer that shows you understand defense in depth

"Redis makes the common case fast and pleasant. Postgres makes the rare
case *impossible*, not just unlikely. I could ship only the Postgres
layer and the system would still be correct — just with a worse UX,
because every rejected double-click would only surface after a full
transaction round-trip. I could not ship only the Redis layer, because
Redis being wrong is not actually rare at scale (restarts, TTL races,
partitions) — it's the exact profile of bug that's invisible in a demo
and expensive in production."

### The two demonstrable scenarios, and how to talk about them

1. **Two users click seats that don't overlap** — no conflict, this is
   the 99% case, both succeed, nothing interesting. Worth saying out loud
   so it's clear you know this ISN'T where the interesting behavior is.
2. **Two users try to select the *same* seat** — Redis's `NX` rejects the
   second one immediately (409, before any DB work). This is what a
   two-browser-tab demo shows.
3. **A hold expires mid-checkout** — `checkHoldsOwnedBy` runs before the
   transaction and catches this with a specific, actionable 409. Reproduced
   manually via `redis-cli del` (see README) since a real 5-minute wait
   isn't demo-friendly.
4. **Redis is bypassed/wrong entirely** — this is what `scripts/race-test.ts db`
   demonstrates directly: two concurrent Postgres transactions,
   Redis check skipped on purpose, racing to insert the same
   `(showId, seatId)`. One wins, one gets a clean `P2002` rejection. This
   is the scenario that *actually* justifies the unique constraint's
   existence, since scenario 2 above means two valid Redis holds on the
   identical seat basically can't happen in the first place.

### Group bookings are "free" from this design

A 4-seat group booking is just `seatIds.length > 1` going through the
exact same transaction. `bookingSeat.createMany([...])` failing as one
statement if *any* row conflicts is what makes it atomic — there's no
seat-by-seat loop with its own commit, so there's no way to end up
having "booked 3 of 4 seats." This wasn't extra work; it fell out of
doing the single-seat case correctly.

### Where Stripe fits into this design — and why it changes nothing

Adding real (test-mode) Stripe payment could easily have complicated the
centerpiece design above; it didn't, because it slots into the exact
spot the mocked payment check already occupied — a gate BEFORE the
transaction, never inside it. `confirmBooking()`'s shape is unchanged:
re-check the Redis hold → verify payment → run the atomic transaction.
Whether "verify payment" means checking a boolean flag or re-fetching a
real PaymentIntent from Stripe's API is a private implementation detail
of that one step; nothing about the Redis/Postgres concurrency guarantee
cares which one is active. This is a good example of a system boundary
holding up under a real feature addition rather than needing to bend —
worth pointing to directly if asked "how do you know your design doesn't
just work for the toy version of the problem."

Two things do differ from the mock, deliberately:
- **The server never trusts the client's claim that payment succeeded.**
  It re-fetches the PaymentIntent from Stripe directly and checks status,
  amount, and metadata (showId + a sorted seat-id key) match this exact
  attempt — otherwise a client could simply lie (`paymentIntentId:
  "fake"`, or replay someone else's successful payment for a different
  cart).
- **A PaymentIntent can only ever be attached to one booking**
  (`Booking.paymentIntentId` is `@unique`) — checked explicitly (a clear
  409) rather than left to surface as a confusing seat-conflict error if
  it ever collided with the existing unique-constraint-violation handler.

A real bug this project's own testing caught: sending a fabricated
`paymentIntentId` (one Stripe has never heard of) initially crashed into
a generic 500 — Stripe's SDK *throws* for a not-found id rather than
resolving with an error status, and that exception wasn't being caught,
so it fell through to the catch-all error handler instead of a clean
client error. Fixed by wrapping the `retrieve()` call and mapping that
specific failure to a 400 ("bad input," not "server broke"). Worth
mentioning as a concrete example of the general rule "a third-party
SDK's failure mode is part of your contract with it too, not just its
happy path" — the fix was one small `try/catch`, but finding it required
actually testing the adversarial case (a curl with a made-up id), not
just the happy path.

### Coupons, food, and wallet — extending the pricing pipeline without touching the transaction

The same "gate before the transaction, never inside it" lesson from
Stripe above applies again to every later addition — coupons, F&B
add-ons, and wallet spend all resolve to a single `finalAmount`
*before* `confirmBooking`'s atomic transaction even opens; the
transaction itself only ever sees one number to charge and one set of
already-validated line items to persist.

The discipline that actually prevents bugs here is narrower than that,
though: `create-payment-intent` (which tells Stripe how much to
charge) and `confirm` (which re-verifies that charge before booking
anything) call the *exact same* pricing functions —
`computeSeatsPricing` → `applyCoupon` → `computeFoodCart` → wallet
deduction — in the exact same order. I actually hit the bug this
guards against while building it: I added food items and wallet
support to `confirmBooking()` first, tested it in isolation, and it
worked — but `create-payment-intent` still only knew about seats and
coupons, so it created a Stripe PaymentIntent for the *wrong* (too
low) amount the moment a food item was added. `confirmBooking`'s
independent recomputation caught the mismatch correctly (that's the
whole point of never trusting the client) and rejected the booking —
which is the right failure mode, but it meant checkout was broken for
anyone who added a snack. The fix was mechanical once diagnosed: make
`create-payment-intent` run the identical pricing pipeline. Worth
mentioning as a real example of "two callers computing the same value
must call the same function" not being a style preference — it's the
difference between a feature working and silently failing at the last
step, and it's exactly the kind of drift that's easy to introduce
piecemeal (I built the confirm-side logic first) and only surfaces
under an end-to-end test, not a unit test of either endpoint alone.

The wallet ledger follows the same "one function, all writers" rule:
every balance change (spend, refund, referral bonus) goes through
`adjustWallet`, which updates the denormalized `User.walletBalance`
and appends a `WalletTransaction` row in the same DB transaction —
so the cached balance is provably never out of sync with the ledger
it's derived from, the same reasoning as `Booking.seatsSnapshot` being
a point-in-time copy rather than something recomputed from
possibly-since-changed data.

---

## 5. Security considerations

- Passwords hashed with bcrypt (10 salt rounds), never returned in any
  API response (Prisma's generated types include `passwordHash`, but
  every route hand-builds its response DTO rather than spreading the
  Prisma row, so it can't leak by accident).
- JWT in an httpOnly cookie (not localStorage) — not reachable by
  injected JS, mitigating XSS-driven token theft. `sameSite: "lax"`.
- **Two cookie names** (`st_customer_token`, `st_admin_token`) because the
  admin app and customer app are different frontends hitting the *same*
  API origin — cookies are scoped by the domain that set them (the API's
  domain), not by which frontend triggered the request. One cookie name
  would mean logging into the admin panel in one tab silently clobbers a
  customer session in another tab of the same browser talking to the same
  API. This is a real, non-obvious bug class worth naming proactively.
- Guest booking lookup (`POST /api/bookings/find`) returns the same 404
  whether the reference is wrong or the email doesn't match — otherwise
  the endpoint becomes an oracle for enumerating valid reference codes or
  confirming which email a booking belongs to.
- Rating eligibility and booking ownership (cancel, "my bookings") are
  enforced server-side against the authenticated user's ID from the JWT,
  never trusted from the request body.
- `express-rate-limit` on both login endpoints (customer + admin),
  windowed 15 minutes / 20 attempts, to blunt credential-stuffing without
  needing a separate service.
- Every write endpoint validates its body with a Zod schema from
  `packages/shared` before touching the database — the same schema the
  frontend forms could (and in this project, do) reuse for client-side
  validation, so the two never drift.

---

## 6. Performance considerations

- The seat map's read path (`GET /api/shows/:showId/seatmap`) does one
  Postgres query for booked seats plus a Redis pipeline (`MGET`-equivalent
  via a pipelined `GET` per seat) for holds — O(seats) Redis round-trips
  collapsed into one pipeline, not N sequential round-trips.
- `Movie.averageRating` is computed on read via aggregate (see README) —
  a deliberate simplicity-over-scale trade documented as such, not an
  oversight.
- The Redis adapter for Socket.io means the real-time layer scales
  horizontally without touching application code — see the monorepo/tools
  section above.
- No N+1 query patterns in list endpoints — Prisma `include` is used to
  fetch relations in the same round trip (e.g. shows with their
  screen/theatre/prices) rather than looping and querying per row.

---

## 7. What I'd improve for production

- **An async, webhook-confirmed payment flow.** Payment IS now real
  Stripe (test mode) — see the new section below — but it's still
  *synchronous*: the client confirms with Stripe.js and the server
  re-verifies the resulting PaymentIntent before booking, all within one
  request/response. A production system supporting payment methods that
  require a redirect (many bank transfer/wallet methods, or cards needing
  3D Secure) can't stay synchronous — you'd create a `PENDING` booking
  (this is exactly why the shared `BookingStatus` enum already includes
  `PENDING`/`FAILED` even though this implementation never persists
  them), reserve the seats, redirect to the payment provider, and only
  flip to `CONFIRMED` when their webhook confirms the charge — with a
  background job to expire/release `PENDING` bookings that never get
  confirmed. This is a meaningfully different, more complex design
  (webhook signature verification, idempotency on the webhook handler, a
  reconciliation job for missed webhooks) — correctly out of scope here,
  but worth being able to sketch, and worth being precise that "real
  Stripe" and "webhook-confirmed async flow" are two different
  improvements, not the same one.
- **Idempotency keys on `POST /api/bookings/confirm`.** A retried request
  (client-side retry on a flaky network, a double-click that the UI
  didn't debounce) currently could — if it somehow got past the hold
  re-check — attempt to book the same cart twice. An `Idempotency-Key`
  header, checked against a short-lived Redis key holding the previous
  response, is the standard fix.
- **Horizontal scaling for Socket.io.** The Redis adapter is already in
  place; what's missing for a real multi-instance deployment is sticky
  sessions (or a transport that doesn't need them) at the load balancer,
  because HTTP long-polling sends multiple requests for the same session
  that must reach its originating instance. With polling enabled, the
  Redis adapter and sticky sessions are both required. WebSocket-only
  transport avoids affinity but removes the polling fallback.
- **Structured logging + request tracing.** Currently just `console.error`
  on unhandled errors; a real deployment wants request IDs threaded
  through logs (especially valuable for debugging a reported
  double-booking-that-didn't-happen-because-the-constraint-caught-it).
- **Releasing holds on socket disconnect**, not just TTL expiry — noted
  in the README as a deliberate cut; worth revisiting if the 5-minute
  window ever felt too long in real usage data.

---

## 8. Monorepo / Turborepo mechanics

- `turbo.json` defines `build`, `dev`, `lint`, `typecheck` pipeline tasks.
  `build` has `dependsOn: ["^build"]` — the `^` means "this task's
  dependencies' `build` task first," which is what makes
  `packages/shared` build before any app that needs its compiled output
  (this became load-bearing, not hypothetical, once `packages/shared`
  gained a real build step for deployment — see below). `dev` is marked
  `cache: false, persistent: true` since a dev server never "completes"
  and its output shouldn't be cached.
- npm workspaces (`"workspaces": ["apps/*", "packages/*"]` in the root
  `package.json`) is what makes `@showtime/shared` resolvable from
  `apps/web`/`apps/admin`/`apps/api` as a normal package import — npm
  symlinks `packages/shared` into each consumer's `node_modules`.
  `packages/shared` ships a real dual build (`dist/cjs` + `dist/esm`, see
  "Deployment architecture" below) rather than being consumed as raw
  source — in local dev, its own `dev` script runs `tsc --watch` for
  both targets in the background (via `turbo dev`, since it's just
  another workspace with a `dev` script), so editing shared code still
  hot-reloads dependent dev servers with no manual rebuild step; that
  watch process is what changed, not the fact that a build exists at all.
- Each app is independently runnable (`npm run dev --workspace=apps/api`)
  specifically so you can demo just the API + `curl`/Postman without the
  frontends, or debug one frontend against a separately-running API.

## 9. Deployment architecture (Vercel + Render, no Docker)

Full details in `DEPLOYMENT.md`; the two decisions worth being able to
explain from memory:

**No Docker.** Both target platforms build directly from source — Vercel
runs a Vite build and serves static output, Render runs a plain Node
build/start command against the repo. Docker earns its keep when you need
byte-identical environment parity across many services, or you're
targeting infrastructure that specifically wants a container (Kubernetes,
Fly.io). The original deployment did not need it. A new, separate
DevOps learning track now plans Docker, Kubernetes, and Terraform on GCP;
these remain planned until implemented and validated.

**`apps/api` has to be a persistent process, not serverless.** This is
the one hard constraint that shapes the whole layout: Socket.io needs a
long-lived connection per client, which a serverless/edge function
platform (Vercel included) fundamentally can't hold — a function
invocation ends, the connection would drop. That's why the API goes to
Render's "Web Service" (an always-on process) rather than, say, Vercel
serverless functions, even though Vercel would have been the simpler
single-vendor answer if the app didn't need real-time.

**The two code changes deployment actually forced** (detailed in
`DEPLOYMENT.md`, and worth being able to explain *why* each was
necessary, not just that it was made):
1. `packages/shared` needed a real, dual-format build (CJS for `apps/api`'s
   plain-`node` runtime, ESM for Vite/Rollup) — discovered concretely when
   a CJS-only build made `apps/admin`'s production `vite build` fail with
   a rollup error ("SEAT_CATEGORIES is not exported"), because Rollup's
   static export analysis doesn't reliably see through TypeScript's
   CommonJS re-export helpers (`export * from "./constants"` compiles to
   `Object.defineProperty` getters, not plain assignments Rollup can
   trace as easily as a native ESM `export`). This is a good story about
   testing an assumption rather than trusting it: the CJS-only build
   type-checked fine and even ran correctly under `node` — it only broke
   in a specific bundler's specific static-analysis pass, which nothing
   short of an actual production build would have surfaced.
2. Auth cookies became environment-aware (`SameSite=Lax` locally,
   `SameSite=None; Secure` in production) because Vercel and Render are
   genuinely different domains — `Lax` cookies aren't attached to
   cross-origin fetch/XHR calls at all (only top-level navigations), so
   without this fix, login would have appeared to succeed (the response
   sets the cookie) while every subsequent authenticated request silently
   had no cookie attached — a bug that's easy to miss testing locally,
   since `localhost:5173` calling `localhost:4000` doesn't trigger it.

---

## 10. GenAI integration — provider swap and the bugs it actually surfaced

Three read-only AI features were added (review summarizer, mood-based
catalog search, a tool-using booking assistant — see README.md for what
they do). The features themselves are the least interesting part of
this round; the actual engineering happened in getting a reasoning-model
provider to behave correctly inside an agentic loop, and it's worth
being able to walk through each failure mode below, because every one of
them is a real bug this project's own testing caught, not a hypothetical.

### Provider lock-in isn't free: the Anthropic → Groq rewrite

The assistant was originally built against Anthropic's Claude API — a
reasonable default when the ask was simply "pick a provider." The user
then said explicitly they already had a Groq API key and specifically
did not want Anthropic. That wasn't a config change: Anthropic's tool-use
wire format (content blocks, `tool_use`/`tool_result` blocks in the
message array) and OpenAI-style function calling (a flat `tools` array,
`message.tool_calls`, `role: "tool"` result messages, used by Groq's API)
are structurally different, not just differently named. The rewrite
touched every AI service file — `aiService.ts` (client + model config),
`assistantService.ts` (the whole tool-use loop), `aiSearchService.ts`,
and `reviewSummaryService.ts`. Worth stating plainly as the general
lesson: picking an LLM provider is not a swappable implementation detail
the way, say, an email provider behind a single `sendEmail()` call is —
the request/response *shape* itself is part of the provider's contract,
and a "just switch providers" ask is a real rewrite, not a config flag.

### Model retirement: guessing a model name vs. asking the provider

The first model tried, `llama-3.3-70b-versatile`, returned a 404
`model_not_found` — it had been retired from Groq's hosted lineup since
it was last used as a reference. Rather than guessing at a replacement
name from memory (which would just as easily go stale again), the fix
was to query Groq's own live `/v1/models` endpoint and pick a currently
served model from that list — landed on `openai/gpt-oss-120b`. Worth
naming as the general pattern: when an API's model catalog can change
out from under you, ask the API what's actually available rather than
hardcoding a name you read somewhere once.

### Silent JSON truncation — a gotcha specific to reasoning models

`gpt-oss-120b` is a "reasoning" model: it spends hidden chain-of-thought
tokens before producing its visible answer, and those hidden tokens draw
from the *same* `max_tokens` budget as the visible output. At the
default reasoning effort, the model's internal reasoning was consuming
enough of that shared budget that the visible JSON response got cut off
mid-string — and it failed silently: valid-looking truncated JSON, no
error thrown, `finish_reason: "length"` buried in a field nothing was
checking. This is genuinely non-obvious if you haven't hit it before,
because it looks exactly like a formatting bug in the prompt, not a
budget problem. Fixed with `reasoning_effort: "low"` (spend less of the
shared budget on invisible reasoning) plus a higher `max_tokens` ceiling
across all three AI services. The transferable lesson: with a reasoning
model, "response got cut off" and "response is malformed" can be the
exact same symptom, and `finish_reason` is the field that tells you
which one you're actually looking at.

### Tool-call batching: the assistant not using the tool schema it was given

The assistant sometimes called `get_showtimes` once per candidate movie
instead of batching them into one call — burning through the
tool-use-round-trip cap (`MAX_TOOL_ROUNDTRIPS`) on bookkeeping instead of
useful work, and cutting a multi-movie query off mid-answer. The root
cause was the tool's own schema: `get_showtimes` took a single `id`, so
there was no way to *express* a batched call even when the model wanted
to make one. Fixed three ways together: the schema changed from a single
`id` to an `ids: string[]` array, the system prompt got an explicit
instruction to batch showtime lookups into one call, and
`MAX_TOOL_ROUNDTRIPS` was raised from 4 to 8 as a safety margin rather
than the primary fix. Worth stating precisely: prompting alone couldn't
have fixed this, because the schema made a batched call structurally
impossible to emit — the fix had to change what the model *could* say,
not just what it was told to prefer.

### The 14-minute hang: an SDK default that was safe in isolation, dangerous in a loop

The worst bug of the round. The model would sometimes pass `city: null`
for an optional string filter (a reasonable way to express "no city
filter"), but that parameter's JSON schema only declared `type:
"string"` — `null` isn't a `string`, so Groq's strict schema validation
rejected the tool call with a 400. On its own that's just a bug to fix.
What made it a 14-minute hang was the interaction with two *separate*
defaults, each individually fine: the Groq SDK client's default
`maxRetries: 2` with backoff, and the assistant's own multi-round
tool-use loop (up to `MAX_TOOL_ROUNDTRIPS` rounds). The 400 was
deterministic — retrying it was never going to succeed — but the SDK
retried it anyway, twice, with backoff, *inside* a loop that could itself
run that failing call across multiple rounds, and each attempt carried
close to the SDK's own 1-minute default timeout before giving up. The
retries and the round-trips multiplied against each other rather than
adding, and the whole thing compounded into a 14-minute hang before
finally surfacing as an error. Fixed on three separate layers, each
addressing a different part of the compounding, not just the trigger:
1. Widened the parameter's schema to `type: ["string", "null"]` so the
   call Groq was actually receiving stops being invalid in the first
   place — the real root cause.
2. Bounded the Groq client explicitly (`timeout: 20_000, maxRetries: 1`)
   instead of trusting the SDK's own defaults, which are reasonable for
   a single standalone call but not for a call that can be retried
   from *inside* an outer retry loop of its own.
3. Wrapped the whole tool-use loop in a try/catch that returns a
   graceful degraded chat message instead of letting any remaining
   failure surface as a raw 500 after however long it takes to exhaust.
This is the clearest example in this project of a **compounding failure
mode**: no single default here was wrong on its own — a 2-retry SDK
default and a bounded agentic loop are both individually sane choices —
but nesting one inside the other multiplied their worst cases together.
The general lesson worth stating in an interview: when you put a
retrying client inside your own retrying/looping logic, audit the
inner client's defaults explicitly rather than inheriting them, because
"safe in isolation" doesn't imply "safe nested."

### Smaller fixes worth a one-line mention

- **Currency**: the assistant initially answered in `$` despite this app
  being INR throughout — fixed with an explicit system-prompt
  instruction, not a code-level formatter, since the number itself was
  already correct and only the symbol the model chose to type was wrong.
- **Seed data**: the review summarizer needs at least 3 comments on a
  movie to produce anything, so `prisma/seed.ts` was updated to seed a
  third customer and replace one lone seeded rating with three, from
  three different users with deliberately mixed sentiment — so the
  feature has something real to summarize immediately after a fresh
  `npx prisma db seed`, rather than only working after someone manually
  adds test reviews.

---

## 11. Access + refresh token rotation — and the bug this replaced

**Where this started**: auditing the existing auth setup surfaced two
findings. The good news: JWTs were already correctly `httpOnly`-cookie-
only — no `localStorage` token storage anywhere, so nothing to fix
there. The real gap: a single JWT, `JWT_EXPIRES_IN=7d`, with no refresh
flow at all — expiry meant a hard, silent logout (any 401 just cleared
the logged-in user in Redux, no retry). And a genuine latent bug
alongside it: the admin cookie's `maxAge` was hardcoded to 24h while the
JWT inside it was signed for 7d — the cookie physically evicted the
token from the browser nearly 6 days before the JWT itself would have
expired, two numbers that were supposed to represent the same thing
drifting apart because nothing forced them to agree.

**The redesign**: short-lived access token (15 min JWT, unchanged
cookie mechanism) + a long-lived, rotating refresh token (a random
opaque value, NOT a JWT — there's nothing to decode, it's just a lookup
key into a new `RefreshToken` table, so a signature would add nothing).
Only the refresh token's SHA-256 hash is ever stored; the raw value
lives only in a second httpOnly cookie, scoped via `path` to its own
`/api/auth` (or `/api/admin/auth`) route so it isn't sent on every
request the way the access cookie is.

**Rotation is single-use, with reuse detection** (`refreshTokenService.ts`):
exchanging a refresh token for a new pair immediately revokes the one
that was presented. If something tries to use an already-revoked token
again, that's not just rejected — every other still-valid refresh token
for that user+audience gets revoked too. The reasoning: a legitimate
client that just rotated has the NEW token already, so a request
carrying the OLD one again is either a harmless race (an accidental
double-fire) or a sign the token was stolen and the thief and the real
user are now racing each other. Since there's no way to tell those
apart from the server's side, and the cost of guessing wrong is
asymmetric (a false positive costs one extra login; a missed theft
costs a session that silently persists forever), it treats every reuse
as theft and kills every session for that audience. Verified live: a
rotated-away token correctly 401s, and the token that replaced it gets
revoked defensively in the same request, confirmed by inspecting
`RefreshToken` rows directly after triggering it deliberately.

**Fixing the maxAge-drift bug at the root, not just the symptom**: the
access-token cookie's `maxAge` is now *derived from the same string*
`jsonwebtoken` signs the token with (`ACCESS_TOKEN_TTL_MS = parseDurationMs(env.jwtExpiresIn)`
in `utils/jwt.ts`), instead of being a separately hand-typed number that
can silently drift from the JWT's real expiry the way the admin cookie
did. One source of truth removes the whole class of bug, not just the
one instance of it that got noticed.

**Frontend side — a de-duped silent-retry, not just a new endpoint**:
both `apps/web` and `apps/admin`'s RTK Query base queries now catch a
401, POST `/auth/refresh` once, and retry the original request before
falling back to logging the user out. The one subtlety: if several
queries fire at once and all hit a stale access token (a common case —
a page firing 3-4 parallel requests on mount), naively refreshing on
each one would have the second and third calls try to use a refresh
token the first one already rotated-and-revoked, incorrectly triggering
the reuse-detection logic above and logging the user out for real. A
module-scoped `refreshPromise` de-dupes concurrent 401s onto one shared
refresh call. (A smaller, separate fix: `apps/admin`'s base query had
*no* 401 handling at all before this — a token expiring mid-session
during any admin mutation would just fail with no recovery and no
visible explanation; it now has the same reauth logic as `apps/web`.)

**A real TypeScript gotcha hit along the way**: the initial
implementation chained `.then().finally()` directly on the refresh
call's result to build the de-duping promise. `vite build`'s `tsc -b`
step failed with `Property 'then' does not exist on type
'MaybePromise<...>'` — RTK Query's base-query return type is
`T | Promise<T>` (it can resolve synchronously), so the plain-`T` branch
has no `.then`. Plain `tsc --noEmit` didn't catch this (a project-
references/build-mode difference), so it only surfaced in the actual
build step, not typecheck — worth remembering that `tsc -b` and
`tsc --noEmit` aren't always going to agree. Fixed by wrapping the
`await` in an async IIFE instead of chaining on the call directly.

---

## 12. Real Web Push, not just an in-app toast — and why that distinction mattered

**The ask**: alert a user if they hold seats mid-booking and then
leave. The interesting design decision here wasn't the feature itself,
it was picking WHICH kind of "notification" that actually means —
this app already has a real-time channel (Socket.io, used for seat-
lifecycle events) and a toast system, either of which could show an
in-app countdown/warning cheaply. But an in-app alert only reaches
someone who still has a ShowTime tab open somewhere; the scenario
described — someone who actually *left* — is precisely the case an
in-app-only notification can't cover. That's what pushed this toward
the browser Push API instead: a real OS-level notification, delivered
via a service worker, that reaches the user even with the tab closed.
Worth being able to articulate that tradeoff explicitly: Web Push is
more moving parts (VAPID keys, a service worker, a permission prompt
most users will decline) for real reach; an in-app toast is nearly free
but only reaches someone already looking at the app — the right choice
depends entirely on which failure case actually matters.

**No job/cron infrastructure existed, and the fix stayed proportional
to that**: this app has always been purely request-driven — no
`node-cron`, no queue, nothing that runs on its own clock. Rather than
bring in a scheduler for one feature, `pushNotificationService.ts` uses
plain `setTimeout`, scoped per `(sessionId, showId)` pair, scheduled the
moment a seat hold is acquired and cancelled the moment it's released
or booked. This is explicitly a single-instance-only design — called
out in the code and in `README.md` rather than silently assumed away —
the same class of tradeoff Socket.io's own room state already makes for
anything not routed through its Redis adapter. Reaching for Redis-backed
scheduling (a sorted set, keyspace notifications) here would have been
solving a scaling problem this deployment doesn't have yet, at the cost
of real complexity today — a deliberate "don't build for load you don't
have" call, not an oversight.

**Rotation logic reused, not reinvented**: deciding "is this warning
still relevant" at fire time reuses `checkHoldsOwnedBy` — the exact same
ownership check `bookingService.ts` already runs immediately before
charging a card. That was a deliberate choice over inventing a second,
slightly-different notion of "still held": the booking flow's own
definition of "do you still have this seat" is the one that actually
matters, so the warning uses it verbatim rather than risk the two
silently disagreeing later.

**A genuinely subtle bug caught in Playwright verification, not code
review**: the frontend's `registerServiceWorker()` initially returned as
soon as `navigator.serviceWorker.register()` resolved. That looks
correct — the registration succeeded — but `register()` resolves as
soon as installation *starts*, before the worker is actually active, and
`PushManager.subscribe()` requires an active worker. The result was a
cryptic `"Failed to register a ServiceWorker... no active Service
Worker"` error that only ever showed up when actually clicking through
the real subscribe flow in a browser — `tsc`/`eslint` had nothing to say
about it, since the code was entirely type-correct, just sequenced
against the wrong lifecycle event. Fixed by awaiting
`navigator.serviceWorker.ready` (which resolves once a worker for that
scope is genuinely active) after `register()`, not instead of it. A good
reminder that browser API *lifecycle* bugs — as opposed to type or logic
bugs — are exactly the category real interactive testing catches and
static analysis structurally cannot.

**Also worth knowing**: Chrome deliberately disables the Push API
inside incognito-style browser contexts (a real Chromium policy, not a
Playwright quirk) — the automated verification for this feature had to
use a persistent browser context instead of a fresh incognito one, or
`subscribe()` failed with a misleadingly generic "permission denied"
regardless of what `Notification.requestPermission()` actually
returned.

**A real product iteration, not a rebuild**: the first version gated
the opt-in banner behind already having a seat held, on the seat map
page only — reasonable at a glance (why ask before there's anything to
protect?), but wrong for the actual goal. Permission has to be granted
*before* an abandonment happens for a push to even be possible later —
gating the ask behind the very moment it's meant to protect means
anyone who abandons their first-ever booking attempt was never eligible
to be warned in the first place; by the time they'd have a reason to
grant permission, it's already too late for that specific booking. The
fix moved the SAME banner component (`EnableNotificationsBanner.tsx`,
renamed from `EnableSeatNotifications.tsx`) to mount once, site-wide, in
`App.tsx` below the navbar — none of the actual push/subscribe/service-
worker logic changed, only where and when the opt-in is offered. A good
example of a requirement that sounds like a small tweak ("show it
earlier") actually being about a timing dependency the first design
missed, not a cosmetic preference.

---

## 13. Four real bugs a UI/UX pass surfaced

Not everything from this round was visual polish — chasing "the app
feels unpolished" surfaced several genuine functional bugs along the way,
worth separating from the motion/theme work above.

**The admin Shows page crashed blank white whenever an event show
existed.** Root cause: the `Show` table is shared between movies and
events (a `kind: "MOVIE" | "EVENT"` discriminator), and the admin
Shows list query (`apps/api/src/routes/admin/shows.routes.ts`) never
got updated to filter on it when the Events feature shipped — an EVENT
row came back with `movie: null`, and `ShowsPage.tsx` rendered
`show.movie.title` unconditionally, throwing with no error boundary to
catch it. The sibling Event Sessions route already filtered the other
way (`kind: "EVENT"`) — this one just never got the matching fix. Two
layers: the real fix (scope the query to `kind: "MOVIE"`), plus a
defensive `show.movie?.title ?? "—"` on the frontend that costs nothing
and stops a future regression of the exact same class from blanking the
page again.

**Abandoning a seat hold mid-selection left it locked for the full
5-minute TTL, not just until the user left.** `SeatMapPage`'s unmount
cleanup only reset local Redux state — it never called the actual
`POST /api/seats/release` for whatever was still held. Someone who held
seats, then clicked Home instead of finishing checkout, kept those
seats locked away from every other customer for however long was left
on the TTL, for no reason once they'd clearly moved on. Fixed by
tracking currently-held seat ids in a ref (not state — the cleanup
effect is deliberately registered once with empty deps, so it doesn't
re-fire on every seat selection) and releasing each of them, server-
side, in the unmount cleanup. A successful booking already empties the
held-seats list via `clearBookingFlow()` before this ever runs, so it
can't accidentally release seats that were just paid for.

**Client-side navigation never reset scroll position.** Unlike a
traditional multi-page site, React Router has no reason to reset scroll
on navigation — no real page load happens. Clicking from a movie
scrolled deep into the reviews straight to a different page used to
land you wherever that scroll position happened to already be, not the
top of the new page. Fixed with a `useEffect` keyed on
`location.pathname` (not the full `location` object) inside the
route-transition component — narrow enough that an in-page filter
change (Home's search/genre/city) doesn't yank scroll back to the top
while someone's still looking at results below.

**The movie/event detail pages buried the actual booking action below
a huge poster and a full synopsis.** The poster column and its
unbounded-width image, plus a full multi-paragraph description, pushed
Showtimes — the one thing anyone's actually on the page to do — well
below the fold. Fixed by shrinking the poster's grid column and capping
its max width, and collapsing the description to 3 lines
(`-webkit-line-clamp`) behind a "Read more" toggle. The same
insight — the poster is a supporting visual, not the point of a
*booking* flow — also drove a companion fix: the showtime/session
picker itself used to be a single `<Button>` whose whole label was one
long concatenated string ("Wed, Sep 23, 03:56 AM · Screen 1 · 3D ·
Hindi") with no visual hierarchy. Extracted into a shared
`ShowtimeSlot.tsx` component (used by both the movie and event detail
pages) that gives the TIME real typographic weight — the one thing
someone's actually choosing between — and demotes date/screen to a
caption with format/language as small pill chips, the same hierarchy a
real ticketing site's time picker uses.

**A fifth, smaller one from the same round**: the movie/event card
grids (Home's "Now Showing," Events, "You might also like," search
results) were capped at 5-per-row on desktop everywhere — the exact
same `xs={6} sm={4} md={3} lg={2.4}` breakpoint set, copy-pasted across
five different pages. Bumped to `xs={6} sm={3} md={2.4} lg={2}`
(6-per-row on desktop, 4 on tablet) everywhere that pattern appeared —
a one-line-per-file change, but worth noting specifically because it
was the same breakpoint tuple duplicated five times: fixing it meant
finding and updating every occurrence consistently, not just the one
page someone happened to be looking at.

---

## 14. Deploying for real — five environment bugs that never show up locally

Everything in this project passed `typecheck`/`lint`/`build` locally
throughout development. None of that caught any of the five real bugs
below — every one of them is a category of problem that specifically
only exists once code leaves a machine where it was written and run
continuously, which is exactly why "it builds on my machine" was never
treated as equivalent to "it's ready to deploy."

**1. A deprecated TypeScript option that worked locally but not on a
fresh install.** Both `packages/shared` and `apps/api`'s tsconfigs used
`moduleResolution: "Node"` — a legacy value TypeScript internally
aliases to `"node10"`. Locally, whatever was already resolved on disk
tolerated it; Render's genuinely fresh `npm install` hit it as a hard
`TS5108` error ("Option 'moduleResolution=node10' has been removed").
Same TypeScript version, same lockfile, different outcome — the honest
lesson is that "compiles for me" can depend on accumulated local state
a truly clean install doesn't have. Fixed by removing the option
entirely: with `module: "CommonJS"` already set, tsc picks a correct
default on its own, with no dependency on a legacy alias that different
versions treat differently.

**2. `NODE_ENV=production` silently broke the build that needed
`NODE_ENV=production` to be set.** The API needs `NODE_ENV=production`
at *runtime* for cookie behavior (`SameSite=None; Secure` across
Vercel↔Render's cross-site relationship — see the auth section above).
But that same env var is visible during the *build* step on Render, and
`npm install` treats it as a signal to skip `devDependencies` — exactly
where every `@types/*` package the TypeScript compile needs actually
lives. The result was a wall of `TS7016: Could not find a declaration
file for module 'express'`-style errors, even though `tsc` itself ran
fine (found on `PATH`). One setting, needed for two different reasons,
fighting itself across two different phases of the same deploy. Fixed
with `npm install --include=dev` in the Build Command specifically —
not by removing `NODE_ENV=production`, since the runtime cookie
behavior still needs it.

**3. Render's free tier has no Shell — so "run the migration/seed
afterward" needed a different design entirely.** The original plan (a
Pre-Deploy Command, or a one-off Shell command after first deploy) both
assumed a paid-plan feature that doesn't exist on free. The actual fix
for the migration was to fold `prisma migrate deploy` directly into the
end of the Build Command — safe to leave permanently, since it's a
no-op once the schema's current. The seed script has no such build-time
answer (you don't want a schema-only migration step to also silently
wipe production data on every deploy) — its real fix was running it
from a local machine instead, pointed at the database's *external*
connection string rather than the internal one used in the API's own
env vars. Two different problems that looked like the same problem
("no Shell") needed two different solutions, not one.

**4. Turborepo hides env vars from a build unless you tell it not
to.** Vercel warned, correctly, that `VITE_API_URL`/`VITE_SOCKET_URL`/
`VITE_STRIPE_PUBLISHABLE_KEY` were set on the project but wouldn't reach
the build — Turborepo's default "strict" env mode only passes through
env vars a task explicitly declares in `turbo.json`. The build still
"succeeded" (Vite happily built with those values simply absent,
`import.meta.env.VITE_API_URL` resolving to `undefined`), which is the
dangerous part: nothing about a green build told you the deployed site
would have no way to reach its own API. Fixed by adding an explicit
`"env"` array to the `build` task. Worth remembering generally: a
successful build is not proof a build did the right thing — it only
proves the steps that ran, ran without throwing.

**5. Vercel's "Root Directory" setting silently double-nests every
other path-based setting.** With Root Directory accidentally set to
`apps/web` (Vercel's own import wizard suggested this, since it detects
a `package.json` there) instead of blank, the *separately* correct
Output Directory setting of `apps/web/dist` got resolved relative to
that root — i.e., Vercel was actually looking for
`apps/web/apps/web/dist`. The build logs looked completely clean right
up until the final "No Output Directory found" error, because the
build itself doesn't care about Root Directory the same way deployment
packaging does. A second, separate trap stacked on top of this one:
clicking "Redeploy" on the already-failed deployment kept reproducing
the exact same error even after the setting was fixed, because Redeploy
reuses the build configuration snapshotted at that deployment's
original creation time, not whatever the project's settings currently
say — only a genuinely NEW deployment (a fresh commit, or an explicit
"create deployment from latest commit" action) picks up a settings
change. Two silent, compounding gotchas that between them produced an
identical-looking error for two entirely different reasons in sequence.


## Planned DevOps interview evidence

After each completed phase, prepare one concrete example and link it in
the journal: a failing/passing CI test, a two-instance booking test, a
rolling update and reconnect, a Redis/node failure, a database restore,
a compatible migration and rollback, a Terraform rebuild, and an alert
followed by diagnosis. Explain the budget lab's shared failure domains,
Spot interruptions, and recovery limits; do not claim high availability
from two API replicas alone.
