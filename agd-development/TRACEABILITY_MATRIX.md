# Requirements Traceability Matrix — f-surf

This matrix connects the product requirement to its main implementation document and minimum test evidence.

| Requirement | Design/implementation source | Minimum verification |
|---|---|---|
| Sign-in required | [User flows](USER_FLOWS.md), [Firebase integration](FIREBASE_INTEGRATION_NOTES.md) | Signed-out user cannot enter feed or read protected menu data |
| First-time profile setup | [Profile and roles](PROFILE_AND_ROLES.md), [Frontend guide](frontend/FRONTEND_GUIDE.md) | New student and lecturer complete relevant fields and reach feed |
| Returning user skips setup | [User flows](USER_FLOWS.md) | Complete profile routes directly to feed |
| Staff/admin privilege control | [Security model](security/SECURITY_MODEL.md) | Self-role escalation and unassigned canteen access denied |
| Vertical food feed | [Frontend UX](FRONTEND_UX_SPEC.md), [Feed and ratings](FEED_AND_RATINGS.md) | Natural scroll, per-card actions, no mandatory full-screen trap |
| Search and filters | [Feed and ratings](FEED_AND_RATINGS.md) | Search/filter/pagination combinations and empty states pass |
| Price/canteen/availability freshness | [Product requirements](PRODUCT_REQUIREMENTS.md), [Firestore schema](backend/FIRESTORE_SCHEMA.md) | Correct fields shown and stale state calculated correctly |
| Recommendation voting | [Feed and ratings](FEED_AND_RATINGS.md), [Firebase integration](FIREBASE_INTEGRATION_NOTES.md) | One vote per user/item; retries do not double count |
| Reports and safety escalation | [Feed and ratings](FEED_AND_RATINGS.md), [Risk register](RISK_REGISTER.md) | Report types route to moderation, not the rating aggregate |
| Neo-brutalist design | [Frontend UX](FRONTEND_UX_SPEC.md) | Token, contrast, focus, responsive and reduced-motion checks |
| 1,000 concurrent-session target | [Scale and performance](operations/SCALE_AND_PERFORMANCE.md) | Staging load test with p95/p99, errors, cost and write contention recorded |
| Future Paystack | [Paystack integration](payments/PAYSTACK_INTEGRATION.md) | No V1 secret exposure; future end-to-end test transactions and webhook controls |
