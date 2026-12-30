# Product Requirements — f-surf

## 1. Product statement

f-surf is an authenticated, campus-specific food discovery application for Arthur Jarvis University (AJU). It helps students and lecturers discover what participating canteens have listed, compare prices, identify the canteen and understand how recently availability was confirmed.

**V1 outcome:** a user signs in, completes a short profile once, and can immediately scroll through useful, current campus food listings.

## 2. Product principles

- Information utility before engagement: meal, price, canteen and availability must be clear before social feedback.
- Trusted data before visual polish: the canteen update process is a core product feature.
- Mobile-first and low-data: assume users may be on constrained devices or campus/mobile networks.
- Privacy by default: never expose personal contact details or named votes to canteens.
- Build for extension, not premature commerce: create clean boundaries for future ordering without implementing checkout in V1.

## 3. V1 goals

1. Require sign-in/create-account before entering the authenticated app.
2. Check profile completion after authentication.
3. Collect the relevant profile fields and route the user directly to the food feed after successful save.
4. Show published food listings in a vertical, scrollable discovery feed.
5. Show food name, price in NGN, canteen, availability, last-confirmed time and an image or placeholder.
6. Support global search and filters for canteen, category, availability and price range.
7. Let eligible signed-in users submit one current meal-recommendation vote per item.
8. Show canteen staff aggregate feedback only for their assigned canteen(s).
9. Let students/lecturers report inaccurate listings separately from ratings.
10. Let staff maintain only their own assigned canteen menus; let admins manage the platform and moderate reports.
11. Make stale, sold-out, unavailable, loading, offline and error states explicit.
12. Prepare the architecture to support a future order/payment workflow without adding payment collection to V1.

## 4. V1 non-goals

- Cart, online ordering, reservations, checkout or pickup scheduling.
- Paystack payment collection, refunds, split settlement or vendor payouts.
- Delivery dispatch, rider tracking or delivery fees.
- Open social posting, public comments, direct messaging or user-uploaded videos.
- Video-first or autoplay feed mechanics.
- Public canteen leaderboards or ranking canteens solely by ratings.
- Full-text/typo-tolerant search unless a dedicated search provider is added.
- Dietary/allergen, halal/vegan or proximity filters unless the data is verified and maintained.

## 5. User types and permission summary

| User | Needs | V1 capabilities |
|---|---|---|
| Student | Find meals, compare price and canteen | Browse, search, filter, view details, vote, report listing issue, manage own profile |
| Lecturer | Find meals conveniently | Same discovery capabilities; lecturer-specific profile fields |
| Canteen staff | Keep menu accurate | Manage listings for assigned canteen(s), update price/availability, see aggregate feedback |
| Admin | Maintain platform integrity | Manage canteens, categories, roles, assignments, reports, moderation and audit records |

There are four user types. Public profile selection must never grant staff or admin permissions. Staff require invitation/approval and explicit canteen assignment. Admins are provisioned through trusted backend tooling.

## 6. Authentication and onboarding requirements

### Canonical flow

1. User opens f-surf.
2. User is shown the welcome/sign-in experience.
3. New user creates an account; existing user signs in using the Firebase Auth provider selected by the team.
4. After successful authentication, the app loads `users/{uid}` and trusted account status.
5. If required profile fields are missing, route to profile setup.
6. Validate and save the profile.
7. Send the user directly to `/feed`—no extra onboarding carousel or manual approval delay for ordinary student/lecturer discovery unless campus policy requires verification first.

Returning users with a complete profile go directly to the feed. Disabled/suspended accounts are blocked from protected actions with a support path. Interrupted profile setup resumes after the next sign-in.

### Profile fields

| Field | Student | Lecturer | Staff | Admin |
|---|---|---|---|---|
| Full name | Required | Required | Required | Required |
| Department | Required (controlled AJU list) | Required (controlled AJU list) | Optional or work-unit equivalent | Optional |
| Level | Required if AJU confirms levels are applicable | Not applicable | Not applicable | Not applicable |
| Phone number | Collect if there is a defined need; otherwise optional | Same | May be operationally required | Optional |
| Account type | Student | Lecturer | Invitation/approval only | Backend-provisioned |
| Canteen assignment | None | None | Admin-managed | Admin policy |

The requested name, department, level and phone fields are supported, but they must be conditional by user type. Do not ask lecturers for a student level. Phone numbers must be private and should not be mandatory without an identified use (verification, support or staff operations). If collected, normalize and validate the format and explain its purpose.

The authentication provider is an implementation decision pending campus validation: email/password, phone OTP or an approved institutional sign-in may be considered. Do not assume AJU has a particular email domain, SSO or student-portal API.

## 7. Food listing requirements

Each card must show:
- Food name.
- Listed price in NGN.
- Canteen name.
- Availability: `available`, `sold_out` or `temporarily_unavailable`.
- Last-confirmed/updated time.
- Image or branded placeholder.

Food details may additionally show description, category, canteen location/landmark, opening hours, portion size and verified dietary/allergen details. Do not publish dietary/allergen claims that the canteen has not confirmed.

Menu records have publication state (`draft`, `published`, `archived`) separately from availability. Staff can create drafts and publish eligible listings; admins can suspend/archive listings under the moderation policy.

## 8. Feed behaviour

- Vertical scrolling is the primary browse interaction.
- The feed is a sequence of information-rich food cards, not videos.
- Use natural browser scrolling. `scroll-snap-type: y proximity` may be tested, but mandatory full-screen snapping is prohibited if it interferes with browsing or accessibility.
- Default results should prioritize available, published listings and a transparent freshness/recency policy. Do not rank mainly by likes.
- Use cursor pagination (initial target 10–20 items; tune by test), deterministic ordering and a stable tie-breaker.
- Search/filter changes must reset or re-anchor pagination correctly and ignore stale in-flight responses.
- No single Firestore listener should stream the entire menu to every user.

## 9. Search and filters

V1 filters: canteen, category, availability and minimum/maximum price. Suggested sort options: recently confirmed, price ascending and price descending.

Search should normalize case/whitespace and support the explicitly implemented food-name lookup. Canteen-name search may be included if supported by the query model. Firestore prefix search is not typo-tolerant full-text search. Debounce input, show active filter chips, provide “Clear all”, combine controls predictably and show a helpful empty state.

## 10. Recommendation votes

The up/down controls ask one question: **“Would you recommend this meal?”** Up means yes; down means no. This is an opinion about an individual menu item. It is not a hygiene score, verified quality inspection, stock report or accusation about a canteen.

Rules:
- Authentication required.
- One current vote per `(uid, menuItemId)`; a user may change or remove their own vote.
- Votes are rejected for unpublished/archived items.
- Decide and enforce whether staff may vote on their own canteen listings; recommended V1 default is to disallow it.
- The client cannot write aggregate counts or percentages.
- Show sample size. Suppress the public percentage below an initial configurable threshold (suggested starting value: 5 votes) and label “Not enough ratings yet”.
- Staff see aggregate item feedback for assigned canteens only, never individual voter identity.
- Admin sees moderation and campus-wide aggregate views; corrections require an audit event.
- No public canteen leaderboard in V1.

## 11. Reports and safety escalation

Rating and reporting are different actions. Separate report reasons should include wrong price, marked available but sold out, wrong canteen, inappropriate listing and other. Safety concerns must be escalated into a distinct, high-priority review path. Reports create a moderation/operations record; they do not automatically rewrite menu data or remove a listing unless a documented emergency policy authorizes it.

Rate-limit reports and record status, timestamps and resolver. Do not expose reporter phone/email to canteen staff.

## 12. Staff and admin workflows

Canteen staff can create/edit listings, upload food images, change price, update availability, pause/archive permitted listings and view aggregate feedback only for assigned canteens. Ownership (`canteenId`) cannot be changed by ordinary staff edits.

Admins can manage canteens/categories, approve staff, assign/revoke canteen access, suspend accounts/listings, moderate reports and inspect audit logs. Privileged actions must be server-authorized and auditable.

## 13. Data freshness and ownership

A listing is a canteen-provided claim, not live inventory telemetry. Staff must have a clear way to confirm availability and update sold-out items. Show “last confirmed” timestamps and a stale label after an agreed threshold (proposed policy to validate: mark “check with canteen” after 2–4 hours without confirmation). Do not silently imply stale data is live. Define a canteen update owner and operational response time before launch.

## 14. Privacy, security and platform operations

- Minimize personal data and publish a privacy notice/support contact.
- Store money as integer kobo (`priceKobo`) and currency `NGN`.
- Validate user input server-side at privileged boundaries.
- Keep role/assignment fields server-managed.
- Use Firebase App Check as a supplementary control, not as a replacement for Auth/Rules.
- Validate and resize images; upload and serve files via Cloudinary (signed staff uploads), not Firestore.
- Keep dev/staging/production Firebase projects separate.
- Set budgets/alerts and test backup restoration.
- Confirm university branding approval and review applicable Nigerian data-protection requirements with an appropriate adviser before launch.

## 15. Success metrics

- Weekly active student/lecturer users.
- Share of published listings confirmed within freshness window.
- Search-to-food-detail conversion.
- Menu accuracy report rate and median time to resolution.
- Staff update frequency and time to mark items sold out.
- Rating participation and abuse rate, interpreted with sample size.
- p75 time to first useful feed content, p95 feed latency, error rate and cost per active user.

Signups alone are not success. Trustworthy, current food information is the core outcome.

## 16. V1 acceptance criteria

- New user can create an account, complete the correct profile fields and land directly in the feed.
- Returning complete-profile user lands directly in the feed after sign-in.
- Incomplete profiles resume setup; disabled accounts cannot use protected features.
- Students and lecturers can browse published listings and see price, canteen, availability and last-confirmed time.
- Feed supports global search/filters and cursor pagination.
- Votes are tied to the correct card and user/item pair; duplicate/retried submissions do not double count.
- Staff cannot see individual voters or manage unassigned canteens.
- Staff price/availability changes are auditable and visible to users according to the freshness policy.
- Reports are distinct from votes and can be reviewed by admins.
- Rules, functions and signed Cloudinary upload authorization are security-tested in Firebase Emulator Suite.
- The system passes a realistic 1,000-concurrent-session staging test before claiming that target.
- No Paystack secret or privileged Firebase credential is present in browser assets.
