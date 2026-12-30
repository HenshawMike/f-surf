# Firebase Backend Guide — f-surf

## 1. Services

- **Authentication:** account creation, sign-in, password recovery/OTP if selected and session identity.
- **Cloud Firestore:** private profiles, access records, canteens, menu items, ratings, reports and audit events.
- **Cloudinary (media):** food image uploads, optimization, transformations and CDN delivery (replaces Firebase Cloud Storage).
- **Cloud Functions for Firebase (2nd gen):** role/assignment administration, signed Cloudinary upload authorization, protected menu operations where needed, vote validation/aggregation, report submission/moderation and future payment endpoints.
- **App Check:** additional abuse resistance for supported Firebase resources; does not replace Auth or Rules.
- **Hosting:** static React application if Firebase Hosting is selected.
- **Emulator Suite:** local Auth, Firestore and Functions tests.

## 2. Environments

Create separate development, staging and production Firebase projects. Names are examples, not guaranteed availability. Do not test destructive changes against production. Register separate web apps and auth domains per environment.

## 3. Authentication and profile completion

Authentication proves identity; it does not decide authority or campus affiliation. After sign-in, load the profile and account status. Incomplete profiles route to `/setup-profile`; complete profiles route to `/feed`. The backend remains authoritative for account status and roles. Do not use browser storage as the source of truth for completion.

Decide whether verification is required before browse, vote or report actions. The client may display verification status, but enforcement must live in Rules/functions.

## 4. Firestore conventions

- Require signed-in, active accounts for menu reads under the current sign-in-first product flow.
- Restrict feed reads to published records.
- Default to available items; allow an explicit filter to include sold-out listings.
- Use `orderBy` + `limit` + `startAfter` for cursor pagination.
- Use generated/random document IDs, not sequential IDs.
- Keep documents comfortably below Firestore's document size limit.
- Never store image binaries/base64 in Firestore.
- Do not fetch the full menu and filter it in the browser.

## 5. Suggested trusted functions

- `adminSetUserRole` — admin-only role change through Admin SDK.
- `adminAssignCanteenStaff` — admin-only assignment/revocation.
- `adminDisableUser` — admin-only disable and token revocation where appropriate.
- `staffCreateOrPublishMenuItem` — validates role, assignment, schema and allowed state transitions.
- `staffUpdateAvailability` — validates assigned canteen and writes audit event.
- `submitFoodRating` — validates auth, profile eligibility, item state, vote and rate limit; updates vote and aggregate idempotently.
- `submitListingReport` — validates reason/payload and rate-limits report submission.
- `adminResolveReport` — admin-only moderation decision and audit event.
- `getCloudinaryUploadSignature` — verifies active account, role and assigned `canteenId`; returns a short-lived signed upload payload scoped to `f-surf/canteens/{canteenId}/menu/{itemId}`.

Every function must validate auth, trusted authorization, input schema and expected state. Make retryable operations idempotent and log a correlation ID.

## 6. Media uploads and delivery (Cloudinary)

Food images are uploaded to **Cloudinary** instead of Firebase Cloud Storage.

- Store images under a predictable folder structure such as `f-surf/canteens/{canteenId}/menu/{itemId}/{versionedFileId}`.
- **Signed uploads only for staff writes:** use a trusted Cloud Function (`getCloudinaryUploadSignature`) that verifies the caller is an active `canteen_staff` assigned to `canteenId` (or `admin`) before returning a short-lived upload signature. Never expose `CLOUDINARY_API_SECRET` in frontend code, `VITE_*` variables or source control.
- Restrict allowed formats (`webp`, `jpeg`, `png`) and maximum file size (e.g., 5 MB), validate actual content type on upload, and strip EXIF/metadata where feasible.
- Store only Cloudinary identifiers/URLs (`imagePublicId`, `imageUrl`, `thumbnailUrl`) in Firestore—never image binaries or base64.
- Deliver optimized, responsive thumbnails using Cloudinary transformations (e.g., `f_auto,q_auto`) and lazy-load below-fold images.
- Store `CLOUDINARY_API_SECRET` in Google Cloud Secret Manager / Firebase Functions secrets; only `VITE_CLOUDINARY_CLOUD_NAME` (and unsigned preset if ever explicitly approved) may appear in client configuration.

## 7. Backups and recovery

Enable scheduled exports/backups according to plan and recovery objectives. Define RPO/RTO, restore into a non-production project and document the procedure. A backup that has never been restored is unproven. Store rules, indexes and function configuration in source control.

## 8. Operational controls

Set budget notifications, Firestore usage monitoring, function error/latency alerts, Cloudinary storage/bandwidth monitoring and authentication abuse monitoring. Budget alerts are not hard spending caps. Review usage after pilot launch and before campus-wide promotion.
