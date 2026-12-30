# Delivery Roadmap — f-surf

## Phase 0 — Campus and product validation

- Interview students, lecturers and canteen operators.
- Confirm participating canteens, location descriptions, menu data and price-update ownership.
- Confirm AJU approval for branding and campus-specific claims.
- Decide Firebase Authentication provider and campus verification approach.
- Confirm whether phone number is needed and what profile fields are required by user type.
- Define freshness, reporting and rating policies.

**Exit:** product policies, canteen participation and accountable operators are confirmed.

## Phase 1 — Foundation and identity

- Create React + TypeScript + Vite project and CI checks.
- Create separate Firebase dev, staging and production projects.
- Configure Firebase Auth, Firestore, Functions, App Check, Emulator Suite and Cloudinary media config.
- Implement sign-in/create-account routes.
- Implement profile completion checks and conditional profile fields.
- Implement trusted staff invitation and admin provisioning.
- Write and test Firestore Security Rules before staff management UI.

**Exit:** new and returning user flows work; role-escalation tests fail safely.

## Phase 2 — Food discovery frontend

- Implement neo-brutalist design tokens and reusable UI primitives.
- Build mobile-first app shell, top bar, food card and natural vertical feed.
- Add search, filters, food detail and canteen detail.
- Implement cursor pagination and query/index strategy.
- Add loading, empty, offline, stale, sold-out and error states.
- Test accessibility, responsiveness and low-data image behaviour.

**Exit:** authenticated students/lecturers can quickly find accurate food listings.

## Phase 3 — Canteen operations and admin

- Build staff workspace scoped to assigned canteen(s).
- Add create/edit/publish/archive menu flows.
- Add price/availability update and audit history.
- Add admin canteen management, staff assignments and report queue.
- Add image upload validation and thumbnail flow.

**Exit:** canteen staff can maintain listings without developer intervention; admins can audit changes.

## Phase 4 — Ratings and moderation

- Implement one current recommendation vote per user/item.
- Add server validation, aggregate processing and idempotency.
- Add minimum-sample display rule and aggregate canteen views.
- Separate listing reports from ratings.
- Add abuse monitoring and moderation processes.

**Exit:** voting cannot be trivially duplicated/manipulated; staff see aggregate data only for their canteen.

## Phase 5 — Pilot and performance hardening

- Pilot with a limited number of canteens and users.
- Load test 1,000 concurrent sessions with realistic feed, image and vote patterns.
- Measure p95 latency, error rate, cost, freshness and report resolution.
- Test weak network conditions and real campus devices.
- Fix high-priority operational and security issues.

**Exit:** acceptance criteria met, support owner ready, rollback and backup recovery tested.

## Phase 6 — Ordering and Paystack (separate scope decision)

- Validate that canteens want to accept digital orders.
- Define merchant of record, order lifecycle, pickup/delivery, refunds and settlement.
- Implement server-side Paystack initialization and verification.
- Implement signed webhook verification, idempotency and reconciliation.
- Test failed, delayed, duplicated and successful payment flows before real launch.

**Exit:** end-to-end test transactions and refund/reconciliation procedures are proven.

## Phase 7 — Delivery and marketplace

Only after ordering is stable: delivery zones, dispatch, courier identity, status tracking, service-level expectations, fees and marketplace seller governance.
