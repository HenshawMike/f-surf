# Firebase Integration Notes — Auth, Profiles, Feed & Ratings

This file is the integration sequence for the product features. For canonical details, use [Firebase Backend](backend/FIREBASE_BACKEND.md), [Firestore Schema](backend/FIRESTORE_SCHEMA.md) and [Security Model](security/SECURITY_MODEL.md); those documents define the service and access contracts.

## 1. Services and purpose

| Service | f-surf responsibility |
|---|---|
| Firebase Authentication | Account creation, sign-in and session identity |
| Cloud Firestore | User profile, access, canteens, menu, ratings, reports and audit data |
| Cloudinary | Food image uploads (signed via Cloud Functions), optimization and CDN delivery |
| Cloud Functions (2nd gen) | Trusted role/assignment, signed image upload authorization, rating, report and moderation operations |
| App Check | Additional abuse resistance |
| Emulator Suite | Local integration and rules tests |
| Firebase Hosting | Static React frontend, if selected |

## 2. Authentication/profile/feed gate

```text
App start
  -> Auth state loading
  -> signed out? -> Sign in / Create account
  -> signed in -> load user profile + account status
  -> account disabled? -> blocked/support state
  -> profile incomplete? -> Profile setup
  -> save successful? -> Food feed
```

1. Subscribe to Firebase Auth state once in the application shell.
2. Use the authenticated `uid` to read `users/{uid}`.
3. Validate fields by account type. Student level is conditional to student profiles; lecturer level is not applicable. Department should use an approved AJU list when available.
4. Phone is private and optional until its purpose/requirement is approved.
5. Mark completion only after validated persistence succeeds.
6. Route directly to `/feed`; returning complete users skip setup.
7. Do not use a local-storage flag as proof of completion.

## 3. Suggested collections

See [Firestore Schema](backend/FIRESTORE_SCHEMA.md) for complete types and constraints. Core paths:

```text
users/{uid}                         # private profile
userAccess/{uid}                    # trusted role/access metadata
canteens/{canteenId}                # campus canteens
menuItems/{itemId}                  # food listings
menuItems/{itemId}/ratings/{uid}    # one current vote per user/item
listingReports/{reportId}           # incorrect listing / safety reports
staffAssignments/{assignmentId}    # admin-managed canteen assignments
auditLogs/{logId}                   # server-created audit trail
```

## 4. Frontend service boundary

Use typed service modules instead of direct Firestore calls scattered through React pages:

```text
src/services/
  auth.service.ts
  profile.service.ts
  menu.service.ts
  canteen.service.ts
  rating.service.ts
  report.service.ts
  staff.service.ts
  admin.service.ts
```

Validate form input with Zod (or equivalent) and validate trusted function payloads again on the backend. Never treat TypeScript types as runtime validation.

## 5. Feed reads

- Require active authenticated account.
- Query published items using the selected availability/sort policy.
- Use indexed, cursor-paginated queries.
- Cache canteen/category metadata and use bounded menu caching that preserves freshness labels.
- Avoid per-card listeners and whole-feed listeners.
- Firestore prefix search is limited; add a search service only when requirements justify it.

## 6. Rating write path

1. User presses the vote control on a specific card.
2. UI enters pending state and prevents accidental repeat taps.
3. Call trusted `submitFoodRating(itemId, vote)`.
4. Function verifies identity, account status, vote value, published item and policy eligibility.
5. Function reads the user's current vote and applies create/change/remove semantics transactionally or through an idempotent event pipeline.
6. Backend updates the aggregate; client cannot send counts or percentages.
7. Client refreshes authoritative vote state and summary.

A timeout must trigger reconciliation of the current vote before a retry is treated as new. The aggregation design must include concurrency tests and a future sharding path if a popular item becomes a hot document.

## 7. Reports and privacy

Submit reports through a validated/rate-limited function or rules path. Report reason must be explicit. Keep reporter identity and contact fields private. A safety concern follows an escalation path distinct from an ordinary thumbs-down.

## 8. Monitoring

Monitor profile-save failures, auth errors, feed query latency, reads per session, function latency/errors, vote/report abuse, Cloudinary bandwidth/storage, Firestore contention and cost by service. Run load tests against a production-like staging project before claiming the target of 1,000 concurrent active sessions.
