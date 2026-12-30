# Risk Register & Overlooked Requirements — f-surf

Resolve high-impact issues before launch. A polished feed will not compensate for inaccurate menus, unsafe permissions or unmoderated ratings.

## 1. Product and UX risks

1. **Sign-in friction:** mandatory sign-in may reduce first-time exploration. The selected flow preserves the requested sign-in-first experience, but test whether a limited public preview is better. Do not add guest access without deciding how it affects campus-only access and voting.
2. **Over-copying TikTok:** a video-first full-screen feed can hide price/canteen details and make comparison slower. Use a food-card feed, not a TikTok clone.
3. **Ambiguous thumbs-down:** a dislike can mean taste, price, hygiene, availability or personal preference. Define the vote as a recommendation only; provide separate structured reports.
4. **Small vote samples:** one or two votes can mislead users and harm a canteen's reputation. Show sample size and suppress results below a threshold.
5. **Vote manipulation:** new accounts or coordinated users may distort item scores. Use authenticated unique votes, App Check, rate limits and anomaly review.
6. **Rating retaliation:** individual voters must not be exposed to canteen staff. Aggregate views only, subject to privacy policy.
7. **Canteen comparisons:** one popular item may dominate a canteen's average. Avoid public canteen leaderboards in V1.
8. **Card density:** one-card-per-screen can slow comparison. Keep price, location and availability visible; test natural scrolling with proximity snap rather than forced full-screen pages.
9. **Missing images:** not every canteen will have quality food photos. Design a strong placeholder and ensure image is not required to understand the item.
10. **No inventory integration:** “available” may become wrong quickly. Display last-confirmed time and define a stale threshold.

## 2. Onboarding and identity risks

11. **Role self-selection:** a user must not grant themselves staff/admin privileges. Staff access requires invitation/approval; admin is provisioned securely.
12. **Unclear identity proof:** decide how current AJU affiliation is validated. Do not assume an email domain or student portal exists.
13. **Over-collection:** phone numbers may not be needed for a menu discovery app. Make optional unless there is a clear use case; keep private.
14. **Profile mismatch:** department and level values can become inconsistent if free text is used. Use a maintained AJU list where possible.
15. **User support:** define who helps with sign-in, account recovery, staff invites and incorrect profile details.

## 3. Campus operations and governance

16. **Canteen participation:** get permission from canteen operators and confirm who owns each menu update.
17. **Price disputes:** log who changed prices, when, and what the previous value was.
18. **Availability responsibility:** agree how often staff must reconfirm stock and what stale means.
19. **Report ownership:** appoint a person/team to review inaccurate listings and safety reports, including outside class hours.
20. **University approval:** confirm permission to use AJU name/logo and publish canteen information.
21. **Operational continuity:** define what happens during holidays, closures, staff turnover and canteen renovations.

## 4. Technical and security risks

22. **Firestore isn't full-text search:** define the V1 search promise or add a search service later.
23. **Unbounded reads:** infinite scroll must still be cursor-paginated; do not load the entire collection.
24. **Hot aggregate documents:** popular items can create write contention. Measure; use idempotent server aggregation and sharded counters if required.
25. **Security rules drift:** keep TypeScript types, validators, rules and indexes aligned; test direct API access in Emulator Suite.
26. **Image abuse/cost:** validate, resize, strip metadata and set upload limits.
27. **Phone-number leakage:** exclude private contact data from staff/admin dashboards and logs.
28. **Cost surprises:** set Firebase budgets/alerts and monitor reads, storage, functions and egress.
29. **Backups:** define recovery point/time objectives and test restoration.
30. **Weak admin security:** least privilege, strong authentication, access review and audit trail.
31. **Network variability:** test on AJU campus connectivity and common Nigerian mobile networks.
32. **Load assumptions:** 1,000 registered accounts is not the same as 1,000 concurrent sessions. Test peak bursts.

## 5. Future payments and commerce risks

33. Decide merchant of record and who receives funds.
34. Confirm Paystack account ownership, canteen onboarding/KYC, split settlement, fees and settlement timing.
35. Define order acceptance, cancellation, refunds, partial refunds and chargebacks.
36. Payment success and canteen acceptance are separate states.
37. Handle webhook retries, signature verification, idempotency and reconciliation.
38. Recalculate order totals server-side and snapshot item prices at checkout.
39. Do not store card data.

## 6. Decisions required before V1 launch

- [ ] Which Firebase Auth provider(s) will AJU users use?
- [ ] Is campus identity verified at signup, later, or not in V1?
- [ ] Can an unverified but signed-in account browse, vote and report?
- [ ] Is phone number truly required? What is its purpose and retention policy?
- [ ] Which exact AJU department and level values are valid?
- [ ] Which canteens participate and who maintains each menu?
- [ ] What is the listing freshness threshold?
- [ ] What is the minimum number of votes before showing an aggregate?
- [ ] Can staff rate items from their own canteen?
- [ ] Who reviews reports and what is the response target?
- [ ] Who approves branding and university affiliation claims?
- [ ] Who owns the product, data, support and operating budget?

## 7. Decisions required before payments

- [ ] Merchant of record and settlement model.
- [ ] Paystack account ownership and canteen onboarding.
- [ ] Pickup/delivery workflow.
- [ ] Order acceptance and timeout rules.
- [ ] Refund, cancellation and dispute policy.
- [ ] Transaction fee allocation and reconciliation owner.
