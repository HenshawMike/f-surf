# Testing Strategy — f-surf

## 1. Unit tests

- Profile completeness rules by account type (student, lecturer, staff, admin).
- Input normalization and phone formatting (where phone is collected).
- Price formatting and kobo conversion.
- Menu schema, status/availability transitions and freshness labels.
- Search normalization and filter serialization.
- Role/assignment policy helpers.
- Rating vote create/change/remove and aggregate math.
- Idempotency logic for retryable server operations.

## 2. Component tests

- Sign-in/create-account validation and error states.
- Profile form field visibility by account type.
- Food card for all availability/freshness states.
- Per-card thumbs controls target the correct menu item.
- Filter sheet, active chips and empty results.
- Loading, offline, image-failure and retry states.
- Staff menu editor validation and unauthorized-state handling.
- Keyboard focus, accessible names and pressed vote state.

## 3. Integration tests (Firebase Emulator Suite)

- New user signs in, creates profile and is routed to feed.
- Returning complete-profile user bypasses setup.
- Incomplete user resumes profile setup.
- Student/lecturer cannot assign themselves staff/admin access.
- Student can read published menu but cannot write menu items.
- Staff can edit only assigned canteen listings.
- Staff cannot change canteen ownership to access another canteen.
- Staff cannot read individual voter identities.
- Client cannot write rating summaries.
- A vote create/change/remove updates aggregates exactly once.
- Duplicate/retried rating requests are idempotent.
- A thumbs-down does not create a safety report or change availability.
- Reports are private and admin moderation is auditable.
- Admin-only operations reject non-admin calls.
- Cloudinary upload signature rejects unauthorized/unassigned callers, wrong-type and oversized uploads.

## 4. End-to-end browser tests

1. New student: create account → complete full name/department/level → phone step according to policy → feed.
2. New lecturer: create account → complete name/department without student level → feed.
3. Returning user: sign in → feed directly.
4. User searches and filters → opens food detail → clears filters.
5. User votes on a visible card while scrolling; ensure the right item is updated.
6. User reports incorrect price; admin resolves report.
7. Staff invitation → authentication → profile → assigned staff dashboard.
8. Staff edits availability; student view reflects changed timestamp/status.
9. Admin assigns and revokes staff canteen access.

## 5. Security testing

Attempt direct Firestore SDK/REST writes bypassing UI; tamper with profile role/assignment; modify menu price or canteen ID; read another user's phone/vote; call protected function with forged UID/role; replay vote/report requests; upload disguised executable/oversized file; use expired/revoked tokens; verify no secrets in bundles and source maps.

## 6. Load and performance testing

Follow [Scale and Performance](SCALE_AND_PERFORMANCE.md). Use staging only. Include feed page reads, pagination, search/filter, images, ratings and staff writes. Test realistic indexes, rules and App Check configuration.

## 7. Release gate

No production release if a critical authorization test fails, a secret is exposed, profile gating can be bypassed, vote aggregates can be client-mutated, backup restoration is untested, or a core new/returning user journey is blocked.
