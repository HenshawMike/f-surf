# Architecture Decision Log — f-surf

## ADR-001: React + TypeScript SPA
**Decision:** React + TypeScript + Vite for V1.  
**Reason:** fast iteration, typed domain models and broad ecosystem.  
**Trade-off:** public SEO is not a V1 priority; reconsider SSR if that changes.

## ADR-002: Firebase as initial backend
**Decision:** Firebase Auth, Firestore, Cloud Functions and Hosting (media moved to Cloudinary; see ADR-012).  
**Reason:** managed services reduce infrastructure overhead for a campus pilot.  
**Trade-off:** Firestore's document/query model differs from relational SQL; a future order/settlement service may need relational transactions.

## ADR-003: Discovery before commerce
**Decision:** V1 has no cart, orders, delivery or payment collection.  
**Reason:** canteen operations, inventory accuracy, merchant settlement and support policies must be validated before financial workflows.

## ADR-004: Server-authoritative roles and ownership
**Decision:** trusted backend operations issue roles and canteen assignments.  
**Reason:** browser input and editable profile fields are untrusted.

## ADR-005: Money uses integer minor units
**Decision:** menu prices use integer kobo (`priceKobo`) and `NGN`.  
**Reason:** avoid floating-point arithmetic and align with future Paystack subunit amounts.

## ADR-006: Listing freshness is explicit
**Decision:** show last-confirmed time and stale state.  
**Reason:** canteen menu availability is human-maintained, not live inventory telemetry.

## ADR-007: Authentication gates the app
**Decision:** users sign in/create an account before entering the feed; profile completion is checked after authentication.  
**Reason:** the product is intended for the AJU campus community and requires a user identity for voting/reporting.  
**Open point:** campus-affiliation verification and whether it gates browsing or voting must be decided before launch.

## ADR-008: Short profile setup then immediate feed
**Decision:** collect only fields relevant to account type, save profile and route directly to `/feed`.  
**Reason:** reduce onboarding friction. Student level is not a lecturer field; phone number remains optional unless an operational purpose is agreed.

## ADR-009: Vertical food-card discovery, not video-first clone
**Decision:** use natural vertical scrolling, clear food cards and per-card actions.  
**Reason:** the user needs to compare meal, price and canteen quickly; full-screen video mechanics add friction.

## ADR-010: Neo-brutalist design system
**Decision:** use Midnight Oil, Soft Oat and Noir as core palette with restrained Lime/Chilli/Sage accents, thick borders and hard shadows.  
**Reason:** distinctive visual identity while maintaining readable information hierarchy.  
**Constraint:** visual style must meet accessibility and responsive requirements.

## ADR-011: Recommendation votes are separate from reports
**Decision:** thumbs-up/down expresses whether a user recommends a specific meal. Accuracy and safety problems use separate reports.  
**Reason:** a negative vote is subjective and must not imply hygiene, fraud or availability claims.

## ADR-012: Cloudinary for food image uploads and delivery
**Decision:** Use Cloudinary instead of Firebase Cloud Storage for uploading, optimizing and serving menu images.  
**Reason:** Built-in image transformations (`f_auto,q_auto`), automatic format/quality optimization and CDN delivery without requiring Cloud Storage bucket setup or custom thumbnail generation Functions.  
**Security constraint:** Staff uploads use short-lived server-signed payloads issued by a Cloud Function verifying role and assigned `canteenId`. `CLOUDINARY_API_SECRET` is strictly backend-only.

## Revisit triggers

- Campus identity or access policy changes.
- Search demand exceeds Firestore's basic query capabilities.
- High contention occurs on item-level rating aggregates.
- Complex financial/reporting requirements exceed Firestore's fit.
- Multiple campuses or independent merchant tenancy become a requirement.
- Observed cost/latency exceeds agreed budgets.
- Accessibility testing shows the visual design needs adjustment.
