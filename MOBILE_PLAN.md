# ShowTime mobile: full customer + admin parity

Decision: 10 December 2026. Learner explicitly requires **both** customer and
admin functionality with an interactive React Native Android interface.
The earlier focused customer-MVP/4-5 hour proposal is superseded. A full day
is acceptable to the learner; it is not a guaranteed delivery deadline.
No mobile code or Android app has been built/tested yet.
Plan one app with customer/admin role-based navigation and separate session
contexts, with authorization enforced by the existing server as well as UI.

## Order and hosting

Phase 0-4 implementation merged -> Phase 5 GCP backend + Vercel integration
checkpoint -> full mobile -> resume deferred Phase 5 acceptance -> Phase 6-13.

22 December decision: learner explicitly deferred remaining deployment checks
to save the working checkpoint and move to mobile. Customer/admin login, page
refresh, logout/login and customer-to-admin booking flow are learner-reported
working; long-lived refresh, permissions, live updates, providers, recovery,
current image audit and capacity/cost are not thereby verified. Phase 5 remains
open. Save/push the existing phase branch first, then isolate mobile work on
its own branch. No mobile feature or device acceptance requirement is removed.
Audit individual baseline/dependency rows as their mobile features are built;
surface blockers instead of assuming every existing API/provider is working.

```text
Customer website (Vercel) ----+
Admin website (Vercel) -------+-> GCP HTTPS API -> PostgreSQL + Redis
React Native Android app ----+   (same business rules and data)
```

Vercel remains the web/admin host, including after GCP learning. The VM runs
API/DB/Redis and one-off database jobs, not duplicate frontend containers.
Existing frontend Docker images remain historical learning artifacts.
Start with fresh guarded demo data; do not claim an old Render migration.

## Existing APIs: reuse first

Movies/events/showtimes, seats/holds, bookings, account features and admin
management already have HTTP APIs. Shared TypeScript DTOs/schemas and
Socket.IO events are reusable; React DOM/MUI screens and browser-specific
storage/PDF/push code need native implementations.

Do not duplicate the booking engine or authorization rules for mobile.
Current source authenticates with separate customer/admin HTTP-only cookies;
it does not already implement a general Bearer-token login flow. Validate
native cookie/session persistence and refresh on Android. If a native auth
adapter/extension is needed, preserve role separation and web security.

Native push uses device tokens, unlike existing browser Web Push subscriptions;
this may need server registration/sending support. Stripe payment UI, location,
ticket PDF/QR/download/share and deep links need native adapters; reuse their
existing business APIs wherever possible. Use a development build/APK where
native modules/remote push require it, not an assumption Expo Go covers all
features. Any provider setup, test credentials or missing capability is an
explicit dependency, never a silently removed feature.

## Initial source inventory, not proof of working behaviour

Read-only inventory found 23 customer and 13 admin page components. These are
page-file counts, not an exact native-screen count or a verified feature list.
Before mobile implementation, expand each feature group below into individual
acceptance rows and record its actual working web/admin baseline. Any source
feature currently broken or not configured stays visible as a dependency.

| Area | Feature baseline to audit and reproduce | Source reference | Evidence now |
|---|---|---|---|
| Customer catalog | Home, search/genres/city, movie details, discovery/trending, recommendations/similar titles | apps/web/src/pages, store/api.ts | Source present; baseline pending |
| Events | Browse, details, sessions and availability | EventsPage, EventDetailPage, events API | Baseline pending |
| Accounts | Register, verify/resend OTP, login/logout, refresh, profile, forgot/reset password | Auth pages and auth API | Baseline pending |
| Booking | Showtimes, interactive seats, selection/hold/release/expiry, conflicts, group flow, checkout, confirmation | SeatMapPage, movie/show/seat/booking APIs | Baseline pending |
| Booking management | My Bookings, guest Find Booking, cancellation/refund semantics, ticket QR/PDF/share | Booking pages and API | Baseline pending |
| Extras | Food, coupons/offers, wallet, loyalty/referral, gift-card purchase/redeem, donations | API slice, Profile/GiftCards/Offers pages | Audit exact implemented operations |
| Reviews | Ratings, eligibility, pagination/voting and review summary | Ratings and movie APIs | Baseline/provider pending |
| Live behaviour | Socket.IO subscriptions, seat updates, reconnect/refetch, duplicate-action handling | lib/socket.ts, seat flow | Baseline pending |
| Location | Permission, denial/unavailable states, city selection and supported nearby lookup | Location APIs/UI | Native adapter pending |
| AI/integrations | Catalog import/discovery, semantic search, assistant and summaries actually exposed by UI | AI/discovery APIs, web components | Configuration/quotas/baseline pending |
| Notifications | Existing notification behaviour, permission/denial, subscription/unsubscribe and native equivalent | push APIs, browser worker/UI | Native extension/provider pending |
| Static/help | About, contact, policies and supported links | Customer pages | Baseline pending |
| Admin auth | Login/refresh/logout, separate role/session, denied customer access | adminApi.ts, admin auth routes | Baseline pending |
| Admin catalog | Movies/events, supported imports/discovery and edit/delete semantics | MoviesPage, EventsPage | Baseline/provider pending |
| Admin scheduling | Theatres/screens, layout editor, shows/event sessions, prices | Theatre/Layout/Shows/EventSessions pages | Baseline pending |
| Admin operations | Bookings, coupons, food items, ratings moderation, gift cards, analytics | Admin page modules and routes | Baseline pending |

No artificial limits to a single example flow. Do not invent unimplemented
desktop functionality as required parity, or treat an existing "not configured"
provider response as a working end-to-end feature. Resolve/agree each blocked
row explicitly before claiming full parity.

## Native interaction and edge-case acceptance

- Phone-friendly navigation and role entry, Android back behaviour, safe areas,
  keyboard handling, validation, responsive lists/forms/seat-layout gestures.
- Loading, skeleton/empty/error/retry states, network loss/reconnect and app
  background/foreground; no false success while a request failed.
- Session persistence/expiry/logout, secure credential handling, no hardcoded
  private keys, customer/admin authorization and cross-user ownership checks.
- Seat hold timers, booked/held/available states, expired or lost holds, repeated
  taps, conflicts, failed/cancelled checkout and correct server-side totals.
- Native permissions, accessibility labels/readability, useful animation with
  reduced-motion support, and tested device-specific integrations.
- Actual Android device tests against the verified API, plus reproducible
  automated checks where useful. Screenshots alone are not completion proof.
- Rehearse installation/startup/data/network needs and an honest interview demo;
  record what is implemented, tested, provider-dependent and still blocked.

## Completion and explanation

Full mobile completion requires every agreed parity row and relevant device
check passing. Track evidence per row; do not substitute elapsed time, screen
count or a compiled build for functional completion. More than a day may be
needed depending on baseline defects, native integrations and device tests.

After completion, create the requested offline interactive HTML revision guide:
screen/component map, state/navigation, reused endpoints, session/Socket.IO
flows, concrete customer/admin examples, native adapters, files and evidence
limits. Explain actual implemented behaviour so the learner can present it.
No mobile implementation, API extension, store publication or device evidence
is claimed by this plan. Keep mobile changes on a separate feature branch/PR.

References: [React Native networking](https://reactnative.dev/docs/network),
[Expo notifications](https://docs.expo.dev/push-notifications/push-notifications-setup/),
[native Stripe](https://docs.expo.dev/versions/latest/sdk/stripe/).
