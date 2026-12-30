# Frontend Engineering Guide — React + TypeScript

## 1. Setup and libraries

Use Vite + React + TypeScript with strict compiler settings and pinned supported Node/package versions. Recommended tools:

- `react-router-dom` for routing.
- Firebase client SDK.
- TanStack Query for server state/cache where appropriate; do not duplicate every Firestore listener in both TanStack Query and component state.
- `react-hook-form` + `zod` for forms and runtime validation.
- Tailwind CSS **or** CSS Modules—select one and implement the design tokens consistently.
- `lucide-react` as the sole icon family.
- Vitest + React Testing Library; Playwright for end-to-end browser journeys.

## 2. Suggested project structure

```text
src/
  app/                 # providers, router, auth/profile gate
  components/
    ui/                # buttons, inputs, sheets, badges
    food/              # food card, price, availability, card actions
  features/
    auth/
    profile/
    feed/
    food-detail/
    canteens/
    search/
    filters/
    ratings/
    reports/
    staff/
    admin/
  hooks/
  lib/                 # firebase client, env validation, schemas
  services/            # typed Firestore/function operations
  types/
  styles/              # tokens, global styles
  test/
```

Keep Firestore queries and business rules out of page components. Use typed service/repository functions and runtime validation at data boundaries.

## 3. Route map

- `/` — route according to auth/profile state; do not expose the feed to signed-out users.
- `/sign-in` and `/create-account` — Firebase Authentication.
- `/setup-profile` — required fields missing for current account type.
- `/feed` — authenticated discovery feed.
- `/food/:itemId` — food detail.
- `/canteens` and `/canteens/:canteenId` — canteen directory/detail.
- `/profile` — own profile and account settings.
- `/staff` and `/staff/menu/:itemId/edit` — staff workspace, role-guarded for UX.
- `/admin` plus `/admin/canteens`, `/admin/users`, `/admin/reports` — admin console.

Auth/profile guards improve navigation; Rules and server authorization remain authoritative.

## 4. App startup/auth state machine

1. Subscribe to Firebase Auth state once at app level.
2. While loading, show a stable splash/loading state; avoid briefly rendering protected content.
3. Signed out → `/sign-in`.
4. Signed in → fetch trusted account status and user profile.
5. Disabled/suspended → blocked/support state.
6. Missing/incomplete profile → `/setup-profile`.
7. Complete profile → `/feed`.
8. Staff/admin routes additionally require trusted role/assignment state; never rely on a hidden link or route guard alone.

Do not use `localStorage` as proof of authentication, role or profile completion. It may hold non-authoritative UI preferences only.

## 5. Feed interaction

- Top bar: f-surf mark; global search and filter actions.
- Context row: AJU campus label and active filter chips.
- Feed: natural vertical list of food cards.
- Card content: image/placeholder, food name, prominent price, canteen/location, availability and last-confirmed time.
- Per-card rail: recommend, not recommend and report. The actions must stay attached to that specific card; do not use a fixed rail whose target silently changes while scrolling.
- Search/filter are global feed controls, not card actions.

Use normal scroll and optional proximity snap only after usability tests. No autoplay video. Don't optimize the feed for watch time or like count.

## 6. UI states every screen must handle

Loading; empty initial menu; no search/filter results; network error/retry; offline/cached data; stale listing; sold-out/unavailable item; image failure; expired session; permission denied; profile-save validation/network failure; pending/failed rating; rate limit; staff invite pending/expired; account disabled.

## 7. Data and performance

- Paginate by Firestore cursor.
- Debounce search; cancel/ignore stale requests after filters change.
- Use short-lived and bounded listeners only where necessary.
- Cache canteen/category metadata; keep timestamps visible when using cached menu data.
- Code-split staff/admin routes.
- Lazy-load and use compressed thumbnails.
- Avoid unnecessary global context rerenders.
- Use optimistic UI only for reversible operations; clearly show pending/failure and confirm authoritative result from the server.

## 8. Accessibility and responsive design

Follow [ACCESSIBILITY_AND_RESPONSIVE.md](../ACCESSIBILITY_AND_RESPONSIVE.md). Every icon-only control needs an accessible name; preserve focus visibility, keyboard order, reduced motion and touch target size. Use text as well as colour for status. Test small phones, landscape, tablets, desktop, zoom and weak networks.

## 9. Environment variables and secrets

Only Firebase web configuration and public identifiers may use `VITE_*` environment variables. All Vite-prefixed variables are bundled for the browser. Never expose service-account JSON, Paystack secret/webhook keys or privileged tokens in frontend env files or source maps.
