# Frontend UX Specification — Neo-Brutalist f-surf

## 1. Design objective

Create a distinctive, confident campus food app using **neo-brutalism**: strong contrast, visible structure, thick outlines, hard offset shadows, bold typography and purposeful colour blocks. The interface should feel energetic without making food information difficult to scan.

The product borrows the vertical discovery rhythm of TikTok, not the video-first interface. Do not make every food listing a full-screen video or hide essential details behind gestures.

## 2. Visual language

### Core palette

| Token | Name | Hex | Intended use |
|---|---|---:|---|
| `--color-midnight-oil` | Midnight Oil | `#123D3A` | Primary dark surface, headers, selected navigation |
| `--color-soft-oat` | Soft Oat | `#F2E9D8` | Main app background and light surfaces |
| `--color-noir` | Noir Black | `#141414` | Primary text, outlines, shadows |
| `--color-acid-lime` | Acid Lime | `#D8F16D` | Primary CTA, selected control, positive accent |
| `--color-chilli` | Chilli | `#B83B2F` | Destructive/negative state, warning accent with light text |
| `--color-sage` | Muted Sage | `#A6B7A3` | Secondary surface, quiet metadata panel |
| `--color-muted-text` | Ink Grey | `#55584F` | Secondary copy on Soft Oat |
| `--color-white` | Warm White | `#FFFCF5` | Raised card surface where additional separation is needed |

Do not use every colour in every component. Most screens should be Soft Oat + Noir, with Midnight Oil as the anchor and Lime/Chilli as small accents.

### Contrast rules

- Noir text on Soft Oat is the default text pairing.
- Soft Oat text on Midnight Oil is the preferred dark-surface pairing.
- Noir text on Acid Lime is suitable for primary action labels.
- Use white or Soft Oat text on Chilli; avoid Noir text on Chilli for small text.
- Never communicate availability, rating or errors by colour alone. Add text and/or icons.
- Validate actual rendered component states against WCAG AA contrast requirements.

## 3. Typography

- Headings: a bold geometric/grotesk family such as Space Grotesk; use a system fallback.
- Body/UI: a highly legible sans-serif such as Inter or a system font stack.
- Headings may be heavy and compact; prices must be visually prominent and tabular where possible.
- Avoid all-caps for long labels. Use uppercase only for short chips or micro-labels.
- Keep body copy readable at mobile sizes; do not shrink metadata to force everything into one card.

## 4. Shape, borders and shadows

- Card/button borders: 2–3px solid Noir.
- Standard corner radius: 8–14px; use a small consistent radius rather than rounded-pill styling everywhere.
- Hard shadow: `5px 5px 0 var(--color-noir)`; compact controls may use `3px 3px 0 var(--color-noir)`.
- Pressed state: translate down/right by the shadow offset and reduce the shadow to zero or one pixel.
- Avoid gradients, glassmorphism, soft diffuse shadows and excessive floating cards.
- Use consistent spacing increments (4, 8, 12, 16, 24, 32px).

## 5. Icon system

Use one icon family such as `lucide-react`; do not mix emoji, filled icon packs and unrelated line icons.

Recommended icons:

| Meaning | Icon |
|---|---|
| Search | `Search` |
| Filter | `SlidersHorizontal` or `ListFilter` |
| Positive vote | `ThumbsUp` |
| Negative vote | `ThumbsDown` |
| Location/canteen | `MapPin` |
| Freshness | `Clock3` |
| Report | `Flag` or `CircleAlert` |
| Close | `X` |
| Clear filters | `RotateCcw` |
| Profile | `UserRound` |

Style icons with a consistent stroke width (roughly 2.5 where the library supports it), clean outlines and square/rectangular bordered button containers. Icon-only buttons need accessible names and visible focus rings.

## 6. Main app layout

### Mobile feed

1. **Top bar:** f-surf wordmark on the left; search and filter controls aligned to the right.
2. **Context row:** “AJU campus” label and optional active filter chips.
3. **Feed:** one-column vertical list of food cards.
4. **Food card:** photo/placeholder, food name, price, canteen, availability and last-confirmed time.
5. **Right-edge card action rail:** thumbs-up, thumbs-down and report action vertically stacked on the right edge of that exact food card. The rail scrolls with its card, so a vote can never accidentally apply to a different item.
6. **Bottom navigation (only if needed):** Feed, Saved (future), Profile. Do not duplicate navigation controls without a clear reason.

Search and filter sit on the right side of the top bar as global tools. Rating/report controls sit on the right edge of each food card. This preserves the visual cue you want while keeping each action attached to the correct meal; do not use one independent fixed thumbs rail whose target changes as the user scrolls.

### Desktop/tablet

- Keep the feed centered with a readable maximum width.
- Use a left or top brand/navigation area and a right utility area only where there is enough room.
- Do not stretch food cards edge-to-edge across wide monitors.
- Preserve the same control hierarchy and data fields as mobile.

## 7. Food card hierarchy

Recommended information order:

1. Food photo or placeholder.
2. Food name.
3. Large, clear price (NGN).
4. Canteen name and location cue.
5. Availability chip.
6. “Updated/confirmed … ago”.
7. Item-specific vote controls.

Price and canteen must not be hidden below a fold or overlaid on a busy image. Avoid text over images unless there is a strong dark/light contrast layer.

Suggested card structure:

```text
┌────────────────────────────────────────────┐
│ f-surf                   [Search] [Filter]  │
├────────────────────────────────────────────┤
│                                            │
│             FOOD IMAGE           ┌──────┐  │
│                                  │  👍  │  │
│                                  │  👎  │  │
│                                  │  ⚑   │  │
│                                  └──────┘  │
├────────────────────────────────────────────┤
│ Jollof Rice                       ₦2,500   │
│ [AVAILABLE]                                │
│ Main Cafeteria · Near [verified landmark]  │
│ Confirmed 18 min ago                       │
└────────────────────────────────────────────┘
```

The sample values above are illustrative, not real AJU menu data.

## 8. Feed motion and scrolling

- Use native vertical scrolling; do not hijack wheel/touch events.
- Optional `scroll-snap-type: y proximity` can add a gentle feed rhythm. Do not use mandatory snap if it makes the feed hard to control.
- Avoid autoplay video and sound.
- Motion should be brief and functional: press feedback, filter panel transition and loading skeletons.
- Respect `prefers-reduced-motion`.
- Do not make content disappear just because a user scrolls past it.

## 9. Search and filter interaction

- Search opens an inline field or full-screen search sheet on narrow screens.
- Debounce typing; do not send a Firestore query for every keystroke.
- Show clear and cancel actions.
- Filter opens a bottom sheet on mobile and a side panel/popover on larger screens.
- Active filters remain visible as removable chips.
- Include “Apply” and “Clear all” where the filter UI has multiple controls.

## 10. Rating interaction

- Buttons are visually distinct but not oversized enough to dominate the food photo or price.
- Selected state must be clear with shape/icon and text/screen-reader state, not colour alone.
- Confirm the user's selection in place; do not open a modal for every tap.
- If the vote is rejected or network fails, restore the previous state and explain the error.
- Add a separate report action. Do not interpret a thumbs-down as a safety complaint.

## 11. Required screen states

Every data-driven screen must account for:

- Initial loading skeleton.
- Empty feed (no menu items published yet).
- No search/filter matches.
- Partial images or image load failure.
- Stale listing.
- Sold-out / temporarily unavailable item.
- Offline state and retry.
- Permission denied / session expired.
- Rate limit or failed vote.
- Successful profile save.
- Staff invitation pending/invalid.

## 12. Component inventory

Recommended reusable components:

- `AppShell`, `TopBar`, `BrandMark`, `CampusBadge`.
- `FoodFeed`, `FoodCard`, `FoodImage`, `PriceLabel`, `AvailabilityBadge`, `FreshnessLabel`.
- `FoodCardActions`, `RatingButtons`, `ReportButton`.
- `SearchSheet`, `FilterSheet`, `ActiveFilterChips`.
- `SignInPage`, `AuthForm`, `ProfileSetupForm`, `ProfileField`.
- `CanteenBadge`, `EmptyState`, `OfflineBanner`, `ErrorState`, `SkeletonCard`.
- Staff/admin components should be separate from public discovery components.

## 13. Responsive breakpoints

Use content-driven breakpoints rather than designing only for named device models. Validate at approximately 360px, 390px, 768px, 1024px and 1440px widths. Check small-height devices and browser zoom as well as width.
