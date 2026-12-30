# System Architecture — f-surf

## 1. V1 architecture

```text
Student / Lecturer / Staff / Admin browser
                  |
                  v
       React + TypeScript + Vite SPA
       (Firebase Hosting or approved host)
                  |
       +----------+-----------+
       |          |           |
       v          v           v
 Firebase Auth  Firestore   Cloudinary CDN
 (identity)    (data)       (food images)
       |          |           |
       +----------+-----------+
                  |
          App Check + Rules
                  |
                  v
        Cloud Functions (2nd gen)
   +--------------+------------------+
   | role/assignment management      |
   | staff menu publication          |
   | signed Cloudinary upload auth   |
   | rating validation/aggregation   |
   | reports/moderation/audit        |
   | future payment endpoints        |
   +---------------------------------+
                  |
           Admin SDK / services
                  |
          Future Paystack API
          (not active in V1)
```

The user must authenticate before accessing the application under the current product decision. Firestore menu reads are therefore for signed-in, eligible users—not unauthenticated public reads. Campus affiliation verification policy remains a launch decision: the team must define whether all signed-in accounts can browse, or whether verification gates browsing and/or voting.

## 2. System boundaries and trust

- **Untrusted:** browser form values, URL parameters, local storage, client role fields, client vote aggregates, uploaded files and payment callback parameters.
- **Trusted after validation:** Firebase Auth identity, server-issued claims/access records, server-validated menu changes, server-maintained rating aggregates and a verified Paystack webhook.
- **Never trust:** hidden/disabled buttons, route guards, user-editable `role`, browser-computed payment amounts or a success redirect.

Route guards are navigation UX only. Firestore Security Rules and trusted Cloud Functions enforce authorization.

## 3. Read and write patterns

- Signed-in student/lecturer reads: published menu items and active canteen/category metadata permitted by security rules.
- Staff reads: assigned canteen menu records, including drafts where policy allows, and aggregate feedback for assigned listings.
- Staff writes: constrained menu create/update/publish operations after backend/rules verify assignment and allowed fields.
- Admin writes: protected Cloud Functions and server-side operations.
- Rating writes: trusted function validates identity, item state and policy; server maintains the aggregate.
- Reports/audit: clients create validated reports through approved path; audit events are server-created and append-only.
- Images: uploads restricted to authorized staff and validated by path, size and content type.

## 4. Why Firebase is appropriate initially

Firebase provides managed authentication, document storage, file storage, hosting and serverless functions without requiring the team to operate a full backend fleet. It is a reasonable starting point for a campus pilot and a 1,000-user design target when read patterns, indexes, rules, listeners and cost are managed deliberately.

Firebase does not make an application automatically scalable. Measure reads, writes, active listeners, image egress, function concurrency and query latency. A registered-user count is not a load test.

## 5. Scalability principles

1. Cursor-paginate every feed/query that can grow.
2. Avoid a global live inventory document or global view counter.
3. Avoid a single hot rating aggregate write target; start with server-side transactional aggregation and shard only when measured contention requires it.
4. Use bounded real-time listeners only for a narrowly scoped operational need.
5. Cache stable canteen/category metadata; use short-lived menu caching compatible with freshness rules.
6. Denormalize display fields such as canteen-name snapshots only deliberately and define update propagation.
7. Commit Firestore indexes and rules to source control.
8. Place Firestore and Functions in compatible regions; verify supported region availability, latency and data-residency requirements before provisioning.
9. Compress thumbnails, lazy-load below-fold images and version image paths.
10. Load test meal-time spikes, search/filter traffic, vote writes and staff updates together.

## 6. Growth path

- **V1:** authenticated discovery, profiles, canteens, staff menu operations, recommendation votes, reports and admin moderation.
- **V1.x:** analytics, notification opt-ins, improved search and staff operations reporting based on pilot evidence.
- **V2:** order service, immutable order snapshots, payment state machine, Paystack webhooks, reconciliation and refunds.
- **V3:** delivery dispatch, courier state, delivery zones/fees and support workflows.
- **Scale/change trigger:** introduce a dedicated search engine or relational transactional service only when observed search, reporting, consistency or cost requirements justify it.

## 7. Capacity assumptions to validate

Test at least 1,000 simultaneous authenticated sessions, plus meal-time burst behaviour. A provisional workload could include 1,000 open sessions, 600–800 home-feed opens within two minutes, one or more pagination requests per active user, search/filter interactions, 5–20 staff updates during peak periods and a realistic rating mix. Replace estimates with pilot observations. Capacity is not certified until p50/p95/p99, error rate, cost and recovery behaviour are measured under staging conditions.
