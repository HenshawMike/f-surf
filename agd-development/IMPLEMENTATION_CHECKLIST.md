# Implementation Checklist

Use this checklist as the build acceptance gate. Do not mark a section complete because the screen exists; complete it when its behaviour and failure cases have been tested.

## Product and campus readiness

- [ ] AJU branding and campus-specific use approved.
- [ ] Participating canteens and accountable menu operators confirmed.
- [ ] Menu fields and price-update workflow agreed.
- [ ] Freshness threshold agreed.
- [ ] Support and report-review owner assigned.
- [ ] Auth provider and campus verification policy chosen.
- [ ] Student/lecturer profile fields and controlled department/level lists confirmed.
- [ ] Phone number necessity and privacy policy confirmed.
- [ ] Rating wording, threshold, staff visibility and own-canteen voting policy agreed.

## Authentication and onboarding

- [ ] New user can create account and authenticate.
- [ ] Existing user can sign in.
- [ ] Auth errors are understandable and recoverable.
- [ ] Profile completeness is checked from trusted persisted data.
- [ ] Student sees student-appropriate fields.
- [ ] Lecturer does not see student level.
- [ ] Staff access requires invitation/approval.
- [ ] Admin has no public registration route.
- [ ] Successful profile save routes directly to the food feed.
- [ ] Interrupted onboarding resumes safely.
- [ ] Phone number is private and not unnecessarily required.

## Discovery feed

- [ ] Cards show food name, price, canteen, availability and last-confirmed time.
- [ ] Missing images have a usable placeholder.
- [ ] Feed uses cursor pagination.
- [ ] Search and filter combine predictably.
- [ ] Active filters can be removed/cleared.
- [ ] Empty, loading, error, offline and stale states exist.
- [ ] Scroll is natural and not trapped by mandatory snap.
- [ ] Search/filter controls remain global; rating actions target a specific card.
- [ ] No autoplay video or engagement-first ranking is required.

## Ratings and reports

- [ ] Rating text clearly means recommendation, not safety or availability.
- [ ] One current vote per user/item is enforced.
- [ ] Vote can be changed or removed.
- [ ] Client cannot write rating aggregates.
- [ ] Retry does not double-count.
- [ ] Minimum sample threshold is applied.
- [ ] Staff sees only aggregate ratings for assigned canteens.
- [ ] Individual voter identity is not exposed to staff.
- [ ] Wrong price, sold-out and safety reports are separate workflows.
- [ ] Abuse/rate limiting and moderation process are tested.

## Firebase and security

- [ ] Dev, staging and production Firebase projects are separate.
- [ ] Firestore rules are tested in Emulator Suite.
- [ ] Role and canteen assignment are backend-controlled.
- [ ] Staff cannot access unassigned canteens by direct API request.
- [ ] Admin operations are protected and audited.
- [ ] App Check is configured appropriately.
- [ ] Indexes are version-controlled.
- [ ] Cloudinary signed upload authorization and type/size controls are enforced (no API secret in client bundle).
- [ ] Backups and a restore test exist.
- [ ] Budget alerts and monitoring are enabled.

## Performance and release

- [ ] Test on small Android phones and desktop browsers.
- [ ] Test weak mobile network and offline recovery.
- [ ] Images are compressed and lazy-loaded.
- [ ] Keyboard and screen-reader checks pass.
- [ ] Browser zoom/text scaling do not break the UI.
- [ ] Load test 1,000 concurrent sessions with realistic behaviour.
- [ ] Measure p95 feed latency, error rates and Firebase cost.
- [ ] Security review and operational runbook completed.
- [ ] Rollback plan tested.

## Payments (future; do not check for V1)

- [ ] Merchant of record and settlement model approved.
- [ ] Paystack secret is server-only.
- [ ] Server recalculates order total.
- [ ] Webhook signature and idempotency verified.
- [ ] Reconciliation, cancellation, refund and dispute processes tested.

## Traceability

Use [TRACEABILITY_MATRIX.md](TRACEABILITY_MATRIX.md) to connect each requirement to the design document and minimum test evidence.
