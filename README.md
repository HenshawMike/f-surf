# f-surf — Complete Product & Engineering Documentation

**Product:** f-surf  
**Institution:** Arthur Jarvis University (AJU)  
**V1 purpose:** authenticated campus food discovery  
**Frontend:** React + TypeScript + Vite  
**Backend:** Firebase  
**Future commerce provider:** Paystack (not activated in V1)

## 1. Product definition

f-surf is a campus-specific food discovery application for Arthur Jarvis University. Students and lecturers sign in, complete a short profile, and enter a vertically scrolling feed showing food listed by participating campus canteens. Every listing should make the food name, price, canteen, availability and last-confirmed time easy to understand.

The interface borrows the fast vertical discovery rhythm of short-form social apps, but it is **not a TikTok clone**. Food information and comparison matter more than video, watch time or engagement. The visual direction is neo-brutalist: bold typography, thick dark outlines, hard shadows and a restrained palette built around Midnight Oil, Soft Oat and Noir Black.

## 2. Canonical first-release flow

**Open f-surf → sign in/create account → complete profile if required → enter the food feed immediately.**

Returning users with complete profiles go directly to the feed after authentication. Canteen staff and administrators use controlled invitation/provisioning routes; they cannot grant themselves elevated roles from the profile form.

## 3. Documentation map

| Document | Purpose |
|---|---|
| [Product requirements](PRODUCT_REQUIREMENTS.md) | Product scope, roles, functionality and acceptance criteria |
| [User flows](USER_FLOWS.md) | New/returning users, staff onboarding, admin onboarding and failure paths |
| [Frontend UX specification](FRONTEND_UX_SPEC.md) | Neo-brutalist design system, layout, card hierarchy and interactions |
| [Feed and ratings](FEED_AND_RATINGS.md) | Vertical feed, search, filters, recommendation votes and reports |
| [Profiles and roles](PROFILE_AND_ROLES.md) | Profile fields, privacy and authorization boundaries |
| [Accessibility and responsive design](ACCESSIBILITY_AND_RESPONSIVE.md) | Keyboard, screen reader, motion, mobile and low-data behaviour |
| [Implementation checklist](IMPLEMENTATION_CHECKLIST.md) | Build and release acceptance gates |
| [Risk register](RISK_REGISTER.md) | Assumptions, operational risks and decisions still required |
| [Roadmap](ROADMAP.md) | Phased delivery sequence |
| [System architecture](architecture/SYSTEM_ARCHITECTURE.md) | Components, trust boundaries and growth path |
| [Architecture decision log](architecture/DECISION_LOG.md) | Decisions and reasons, including decisions to revisit |
| [Frontend engineering guide](frontend/FRONTEND_GUIDE.md) | React structure, libraries, routes and state management |
| [Firebase backend guide](backend/FIREBASE_BACKEND.md) | Firebase services, environments and trusted operations |
| [Firestore schema](backend/FIRESTORE_SCHEMA.md) | Collections, fields, indexes and query patterns |
| [Firebase integration notes](FIREBASE_INTEGRATION_NOTES.md) | Auth/profile/feed/rating integration sequence |
| [Security model](security/SECURITY_MODEL.md) | Authorization matrix, rules principles and privacy |
| [Scale and performance](operations/SCALE_AND_PERFORMANCE.md) | 1,000 concurrent-session test strategy and cost controls |
| [Testing strategy](operations/TESTING_STRATEGY.md) | Unit, integration, end-to-end, security and load tests |
| [Deployment runbook](operations/DEPLOYMENT_RUNBOOK.md) | Environments, CI/CD, secrets, release, rollback and incident response |
| [Paystack integration](payments/PAYSTACK_INTEGRATION.md) | Future secure ordering/payment architecture |

## 4. Recommended technology stack

- React + TypeScript + Vite; strict TypeScript enabled.
- React Router for route handling.
- Firebase Authentication, Cloud Firestore, Cloud Functions (2nd gen), App Check, Emulator Suite and Firebase Hosting.
- Cloudinary for food image uploads, optimization and CDN delivery (replaces Firebase Cloud Storage).
- TanStack Query for server state where it adds value; local React state for transient UI state.
- React Hook Form + Zod for validated forms and runtime data validation.
- Tailwind CSS **or** CSS Modules; choose one styling approach and apply the design tokens consistently.
- `lucide-react` as the single icon family, using consistent, bold outline strokes.
- Vitest + React Testing Library; Playwright for browser journeys; k6 or Artillery for load tests.

## 5. Non-negotiable engineering rules

1. Authentication, profile completion and authorization are separate concerns. A profile field is never proof of privileged access.
2. All in-app food discovery requires a signed-in account under the current product decision. Decide separately whether campus affiliation must be verified before browsing or voting.
3. Staff roles and canteen assignments are granted only by trusted backend/admin operations.
4. A staff account can manage only explicitly assigned canteen(s).
5. Feed reads are paginated. Never fetch the entire menu or attach an unbounded real-time listener to the feed.
6. Search must not be described as full-text search unless a dedicated search service provides that capability.
7. Phone numbers and individual votes are private. Canteen staff receive aggregate feedback only.
8. Clients cannot write rating aggregates, moderation decisions, audit logs or privileged fields.
9. Availability is a canteen-provided, time-sensitive statement—not a guarantee that food remains in stock when a user arrives.
10. Paystack secret keys and privileged Firebase credentials never enter frontend code, public environment variables or source control.
11. Paystack, carts, orders and delivery are future scope. Do not activate payment collection until merchant, settlement, refund and support policies are agreed.
12. Do not claim 1,000 concurrent-user capacity until realistic load tests and production monitoring demonstrate it.

## 6. Implementation order

Start with campus validation and the identity policy. Build Firebase environments and authorization before staff write access. Implement the sign-in/profile flow, then the feed and canteen directory, then staff/admin operations, then recommendations and moderation. Pilot and load-test before campus-wide release. Ordering and Paystack are a separate future phase.

## 7. Project status and unresolved decisions

This package is an engineering blueprint, not evidence that the product has already passed security, legal, operational or load testing. Before launch, the team must confirm: authentication provider; AJU identity verification method; official department/level lists; participating canteens; listing freshness rules; report response owner; rating wording/threshold; university branding approval; operating budget; privacy notice and applicable data-protection review.
