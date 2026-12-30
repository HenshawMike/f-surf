# Scalability & Performance Plan — 1,000 Users

## 1. Define the load target

“1,000 users” is ambiguous. Distinguish:
- 1,000 registered accounts.
- 1,000 monthly/weekly active users.
- 1,000 simultaneous active sessions.
- 1,000 users opening the menu within a short meal-time burst.

Design and test for 1,000 concurrent active sessions as a conservative initial target, but establish a measured traffic profile before claiming capacity.

## 2. Workload model to test

Example test profile (replace with observed pilot metrics):
- 1,000 authenticated browser sessions.
- 60–80% open the home menu within a 2-minute peak.
- Each authenticated session loads the first feed page and may paginate; profile reads, search/filter queries and rating requests are also represented.
- Filters/search cause bounded additional reads.
- 5–20 staff users update availability during peak periods; include realistic per-item rating writes and report submissions.
- Images are served as compressed thumbnails through cache/CDN.

Run both ramp-up tests and sudden meal-time spike tests. Test cold-cache and warm-cache cases.

## 3. Firestore cost and throughput controls

- Each document read can contribute to billing; a listener may incur reads on initial load and subsequent updates.
- Avoid a listener on the entire menu for every user. Use paginated queries and short-lived listeners only on visible subsets if needed.
- Cache canteen and category metadata.
- Do not increment a single global `viewCount` document for every page view.
- Use Analytics or an event pipeline for aggregate usage rather than hot Firestore counters.
- Avoid broad collection scans, N+1 reads and repeated profile fetches.
- Exempt large unused text fields from indexing; keep indexes only for actual query patterns.
- Set query limits and pagination everywhere.
- Monitor reads, writes, storage, network egress and function invocations.

## 4. Latency goals (initial targets, not guarantees)

- First meaningful menu content: p75 under 2.5 seconds on a representative mobile connection.
- Menu query API/Firestore response: p95 under 800 ms under target load (excluding mobile network variability).
- Staff availability update visible: p95 under 5 seconds.
- No unbounded query or full collection download.

Measure on real devices and mobile networks. Adjust targets based on campus conditions.

## 5. Caching strategy

- Static JS/CSS and versioned assets: long-lived CDN cache.
- Food images: immutable/versioned paths and long-lived cache; new image gets a new path.
- Canteen/category metadata: client cache for several minutes; invalidate on admin change.
- Menu listings: short cache (e.g. 30–90 seconds) if freshness policy permits; show updated timestamp.
- Availability: either short polling/refresh or bounded realtime updates for the current canteen page. Do not promise instant global inventory.

## 6. Images and network

- Accept JPEG/PNG/WebP only as policy permits; convert to WebP/AVIF where supported.
- Limit upload size (e.g. 3–5 MB original) and generate thumbnail variants.
- Lazy-load below-the-fold images.
- Set width/height to avoid layout shift.
- Use responsive `srcset` or equivalent image sizing.
- Provide fallback image and text-first experience when images fail.

## 7. Backend and regional placement

Choose Firestore database location carefully; it is difficult to change later. Place functions near Firestore to reduce latency. Select a region with acceptable latency, availability and data-residency implications for Nigerian users. Check actual Firebase region availability and pricing before choosing; do not assume a Nigeria region exists.

## 8. Load test plan

Use k6, Artillery or a comparable tool against a staging project. Test:
1. 100 concurrent users baseline.
2. 500 concurrent users.
3. 1,000 concurrent users sustained for 10–20 minutes.
4. 1,000-user burst in under 60 seconds.
5. Staff write burst while reads continue.
6. Search/filter/pagination mix.
7. Rating vote bursts on popular items and idempotent function retries.
8. Profile/auth startup and staff availability updates during read peaks.
7. App Check enabled and production-like rules.

Capture p50/p95/p99 latency, error rate, Firestore read/write volume, function concurrency, CPU/memory, egress and cost estimate. Fix bottlenecks, then repeat. Do not use production user data in load tests.

## 9. Scaling beyond 1,000

Firebase can scale beyond this target, but architecture and billing still need monitoring. Introduce a search engine only when search requirements justify it. Consider a relational database for complex order inventory, settlement and reporting if transaction consistency/query needs outgrow Firestore. Use evidence and cost modelling, not premature microservices.
