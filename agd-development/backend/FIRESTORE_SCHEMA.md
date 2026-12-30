# Firestore Data Model — f-surf

The schema is tenant-aware enough for one university and keeps authority separate from editable profile information. The team must choose one consistent `universityId` convention before implementation; for a single-campus release it may be a constant `aju` or omitted consistently. Do not mix both conventions.

## 1. `/users/{uid}` — private profile

```ts
type UserProfile = {
  uid: string;
  fullName: string;
  accountType: 'student' | 'lecturer' | 'canteen_staff' | 'admin'; // display/profile only
  departmentId?: string;
  level?: string;               // student-specific where applicable
  phoneNumber?: string;         // private; normalize if collected
  phoneVerified?: boolean;
  profileCompleted: boolean;
  campusVerificationStatus: 'unverified' | 'pending' | 'verified' | 'rejected';
  accountStatus: 'active' | 'suspended' | 'disabled';
  createdAt: Timestamp;
  updatedAt: Timestamp;
};
```

`accountType` is not authorization. Profile reads are owner-only by default; admin access should use a controlled backend path and least privilege. Staff interfaces must not expose student/lecturer phone numbers.

## 2. `/userAccess/{uid}` — server-managed access

```ts
{
  role: 'student' | 'lecturer' | 'canteen_staff' | 'admin';
  canteenIds: string[];          // empty except assigned staff/admin policy
  disabled: boolean;
  updatedAt: Timestamp;
  updatedBy: string;
}
```

Only trusted backend/Admin SDK operations can create/update this record. For small assignment counts, custom claims may mirror trusted access data, but claims size and refresh behaviour must be considered. Never accept client-supplied roles or canteen IDs.

## 3. `/canteens/{canteenId}`

```ts
{
  name: string;
  description?: string;
  locationText: string;
  openingHours?: Record<string, { open: string; close: string; closed?: boolean }>;
  status: 'active' | 'temporarily_closed' | 'inactive';
  sortOrder: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

Use only verified campus names, location text and hours. Keep location descriptions useful without requiring geolocation.

## 4. `/menuItems/{itemId}`

```ts
{
  name: string;
  normalizedName: string;
  description?: string;
  categoryId: string;
  canteenId: string;
  canteenNameSnapshot: string;
  priceKobo: number;             // integer minor units
  currency: 'NGN';
  imagePublicId?: string;        // Cloudinary public ID (e.g. f-surf/canteens/{canteenId}/menu/{itemId}/{fileId})
  imageUrl?: string;             // secure Cloudinary delivery URL
  thumbnailUrl?: string;         // optimized Cloudinary thumbnail URL (e.g. f_auto,q_auto)
  status: 'draft' | 'published' | 'archived';
  availability: 'available' | 'sold_out' | 'temporarily_unavailable';
  lastConfirmedAt?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string;
  updatedBy: string;
  version: number;
  ratingSummary?: {              // server-maintained only
    positiveCount: number;
    negativeCount: number;
    totalCount: number;
    updatedAt: Timestamp;
  };
}
```

Validate price and allowed state transitions server-side. Price history may be a subcollection or audit event if operators need it. `canteenId` is immutable for normal staff updates; moving an item is a controlled admin workflow.

## 5. `/categories/{categoryId}`

```ts
{ name: string; slug: string; active: boolean; sortOrder: number; }
```

## 6. `/staffAssignments/{assignmentId}`

```ts
{ uid: string; canteenId: string; active: boolean; createdAt: Timestamp; createdBy: string; revokedAt?: Timestamp; revokedBy?: string; }
```

Admin/backend only. Revoke promptly when staff leave a canteen. Keep assignments queryable by UID and canteen ID.

## 7. `/menuItems/{itemId}/ratings/{uid}`

```ts
{
  vote: 'up' | 'down';
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

Document ID equals the voter's UID to enforce one current vote per user/item. Clients should call a trusted function such as `submitFoodRating`; they must not write the aggregate. A transaction or idempotent event-processing design updates the summary. If volume causes contention, use sharded counters or an aggregation collection after measurement.

## 8. `/listingReports/{reportId}`

```ts
{
  itemId: string;
  canteenId: string;
  reporterUid: string;
  reason: 'wrong_price' | 'not_available' | 'wrong_canteen' | 'inappropriate' | 'safety_concern' | 'other';
  note?: string;
  status: 'open' | 'under_review' | 'resolved' | 'dismissed' | 'escalated';
  createdAt: Timestamp;
  resolvedAt?: Timestamp;
  resolvedBy?: string;
}
```

Keep report access restricted. Safety concerns use an escalation policy. Staff may receive a sanitized actionable report only if approved by the moderation policy; reporter identity remains private.

## 9. `/auditLogs/{logId}`

Server-created append-only events: actor UID, action, target type/ID, canteen ID if relevant, timestamp, request/correlation ID and minimal before/after summary. Do not log phone numbers, secrets or full private profiles unnecessarily.

## 10. Future commerce collections (do not implement in V1)

- `/orders/{orderId}` — customer/canteen and immutable item/price snapshots, amount, currency, status and timestamps.
- `/paymentAttempts/{attemptId}` — provider, reference, amount, status, verification metadata and idempotency key.
- `/webhookEvents/{eventId}` — event deduplication and processing state.
- `/refunds/{refundId}` — refund state and provider reference.

A future order must snapshot item name, canteen and price at purchase time; never reconstruct past orders from current menu data.

## 11. Query patterns and indexes

| Screen | Query | Notes |
|---|---|---|
| Feed | signed-in user; `status == published`; availability policy; deterministic order | Cursor pagination |
| Canteen filter | feed query + `canteenId == X` | Composite index likely |
| Category filter | feed query + `categoryId == X` | Composite index likely |
| Price sort/filter | feed query + bounded price/order fields | Validate supported index combinations |
| Staff dashboard | assigned `canteenId` + non-archived states | Bound assignment list; paginate |
| Admin reports | open/escalated status + `createdAt` | Paginate and restrict admin access |

Firestore Rules are not filters: query shape must prove every returned document is authorized. Commit `firestore.indexes.json` and test all query variants in Emulator Suite.

## 12. Search limitation

Firestore is not a general full-text search engine. Use a clearly bounded normalized-prefix approach in V1 and state its limitations. Add a dedicated service (e.g. Algolia, Typesense or Meilisearch) only when typo tolerance, synonyms or relevance ranking are justified.
