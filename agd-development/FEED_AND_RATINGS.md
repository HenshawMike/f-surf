# Food Feed, Search, Filters & Ratings

## 1. Feed model

A feed item represents one menu listing, not a video post. The feed must answer four questions immediately:

1. What food is this?
2. How much is it?
3. Which canteen has listed it?
4. Is it still believed to be available, and when was that last confirmed?

### Feed query rules

- Query only `published` items.
- Default to `available` first, but allow users to include sold-out items through a filter.
- Use a deterministic sort with a stable tie-breaker (for example `lastConfirmedAt` descending plus document ID).
- Use cursor pagination (`startAfter`) with a modest initial page size (for example 10–20 cards; tune with device/network tests).
- Fetch the next page when the user approaches the end of the loaded list.
- Cancel or ignore stale in-flight requests when search/filter state changes.
- Do not attach a real-time listener to the entire feed. Use one-time paginated reads by default; reserve listeners for narrowly scoped, high-value changes.

## 2. Why not a literal TikTok clone?

A video-first, one-full-screen-item-at-a-time feed adds friction to a task that depends on comparing price and location. It also encourages engagement metrics that are not the product's goal.

Adopt these parts:
- Vertical browsing.
- Strong visual focus on one food card at a time.
- Quick, obvious per-item actions.
- A persistent sense of where the user is in the feed.

Do not adopt these by default:
- Autoplaying videos.
- Infinite content optimized for watch time.
- Gesture-only controls.
- Full-screen cards that hide the next option and slow comparison.
- Ranking meals mainly by likes.

## 3. Search

V1 search should be honest about its capabilities. Firestore is not a general full-text search engine. A normalized food-name field and prefix-search approach can support basic name lookup if the required indexes and normalization are designed and tested. For typo tolerance, synonyms, relevance ranking or broad multi-field search, add a dedicated search service later.

Search requirements:
- Normalize case and whitespace.
- Search food names first; decide explicitly whether canteen names are included.
- Debounce requests.
- Keep query state in the UI so users can clear or refine it.
- Combine search and filters predictably.
- Return a clear empty state.

## 4. Filters

V1 filters:

- Canteen.
- Category.
- Availability.
- Minimum and maximum price.

Do not add filters that the data cannot support accurately. “Near me”, dietary suitability, halal, vegan, allergens and delivery time all require validated data and possibly location permissions; they are not assumed V1 fields.

## 5. Rating language and semantics

The two buttons answer one narrowly scoped question:

**“Would you recommend this meal?”**

- Thumbs up = “Yes, I would recommend it.”
- Thumbs down = “No, I would not recommend it.”

This is a subjective meal recommendation signal. It is not a verified hygiene score, objective food-quality audit, availability report or canteen-wide grade.

Consider testing “Worth trying” / “Not for me” labels against thumbs-up/down. The wording should make clear that a negative vote is a preference, not an accusation.

## 6. Rating rules

- A user must be authenticated to vote.
- One current vote per `(userId, menuItemId)`.
- A user may change or remove their vote.
- A vote is attached to the menu item ID; it does not attach to the canteen generally.
- A user cannot vote on an unpublished or archived item.
- Enforce eligibility, ownership and rate limits on the server or through fully tested security rules plus trusted aggregation.
- Add App Check and abuse controls; do not rely on obscurity of frontend buttons.
- Do not let users write aggregate counts or percentages.
- Do not allow staff to vote on their own canteen items if that creates a conflict; decide and enforce this policy.

### Display policy

Display both positive share and total number of votes. Example: “82% would recommend · 17 votes”. If fewer than a configured minimum (suggested starting point: 5 valid votes), display “Not enough ratings yet”. Test the threshold with actual usage; do not present a tiny sample as authoritative.

Do not display a canteen leaderboard in V1. A canteen average can conceal differences between menu items and punish a canteen because one item has more votes than another.

## 7. How results appear for each audience

### Student / lecturer

- See the aggregate only when the minimum sample threshold is reached.
- See whether they have voted on the current item.
- Change or remove their own vote.
- Never see voter names or phone numbers.

### Canteen staff

- See per-item positive/negative totals or recommendation percentage for listings belonging to their assigned canteen.
- See sample size and trend over time where enough data exists.
- See listing reports relevant to their own menu only to the extent approved by the admin policy.
- Do not see who voted or how a named student voted.
- Cannot change or delete votes or aggregate figures.

### Admin

- See campus-wide and per-canteen aggregates.
- See vote volume, unusual spikes and abuse signals.
- Review reports and take moderation action through an auditable process.
- Cannot silently edit votes to improve a public score; corrections require a documented moderation event.

## 8. Ratings versus reports

Keep these separate in both UI and data model:

| User action | Meaning | Effect |
|---|---|---|
| Thumbs up/down | Personal recommendation | Updates item-level rating aggregate |
| Report wrong price | Listing accuracy complaint | Creates moderation/operations report |
| Report sold out | Availability complaint | Creates report for staff/admin review |
| Report incorrect canteen | Listing data issue | Creates report for admin review |
| Report safety concern | Potential serious issue | Escalated review; never treated as an ordinary dislike |

A report must not automatically remove a listing or alter its price unless a defined emergency policy and authorized reviewer approve that action.

## 9. Suggested Firestore shape

```text
menuItems/{itemId}
  ...menu item fields...
  ratingSummary: {
    positiveCount: number,
    negativeCount: number,
    totalCount: number,
    updatedAt: timestamp
  }

menuItems/{itemId}/ratings/{uid}
  vote: "up" | "down"
  createdAt: timestamp
  updatedAt: timestamp

listingReports/{reportId}
  itemId: string
  canteenId: string
  reporterUid: string
  reason: string
  note?: string
  status: "open" | "under_review" | "resolved" | "dismissed"
  createdAt: timestamp
  resolvedAt?: timestamp
  resolvedBy?: string
```

This is an initial logical shape, not permission to let clients write every field. In particular, `ratingSummary` must be server-maintained. Consider storing rating summaries separately if menu item documents become too frequently written or if permissions/read patterns are cleaner that way.

## 10. Aggregation and idempotency

At the expected early scale, a trusted callable function or carefully designed server-side transaction can validate the user vote and update its aggregate. Before launch, test contention on popular items.

If vote volume causes contention:
- Store individual vote documents keyed by UID and item ID.
- Process create/update/delete events through an idempotent Cloud Function.
- Track event processing so retries do not count the same change twice.
- Use sharded/distributed counters if a single aggregate document becomes a hot write target.
- Periodically reconcile aggregates against source vote documents or immutable events.

Do not introduce distributed counters before measurement requires them; do not assume a single hot document will scale indefinitely either.

## 11. Moderation and abuse monitoring

Monitor:
- Many new accounts voting on the same item in a short period.
- Unusual bursts from a shared device/network where signals are available and lawfully collected.
- Repeated account creation or vote toggling.
- Staff attempts to access unrelated canteen feedback.

Use rate limits and review workflows. Avoid collecting invasive device fingerprints. Define who can hide abusive content and how an appeal/correction is recorded.

## 12. Acceptance tests

- A vote always applies to the visible food item, not the next/previous item after a scroll.
- A user cannot create duplicate votes for the same item.
- Changing from up to down changes the aggregate exactly once.
- Retrying a timed-out request does not double count.
- Client attempts to modify aggregate fields are rejected.
- Staff can read only aggregates for assigned canteens.
- A thumbs-down never changes availability or creates a safety report.
- Users can report an incorrect price without submitting a rating.
