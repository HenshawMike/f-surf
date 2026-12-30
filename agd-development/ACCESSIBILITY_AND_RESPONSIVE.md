# Accessibility & Responsive Design

## 1. Principle

Neo-brutalism is a visual style, not permission to sacrifice accessibility. Strong borders and colour blocks can improve structure, but every action must remain discoverable and usable without colour, precise pointer control or motion.

## 2. Interaction requirements

- Every icon-only button has an accessible name (for example, “Search food”, “Filter food”, “Recommend this meal”, “Do not recommend this meal”).
- Buttons and inputs are reachable in a logical keyboard order.
- Visible focus indicators must not be removed for stylistic reasons.
- Touch targets should be at least 44 by 44 CSS pixels where practical.
- Rating state must be exposed to assistive technology (`aria-pressed` for toggle buttons where appropriate).
- Do not rely only on hover to reveal important controls.
- Provide visible text for sold-out, available, stale and error states.

## 3. Motion and scroll

- Preserve native scrolling and browser zoom.
- Avoid mandatory scroll snapping; allow users to stop between cards.
- Respect `prefers-reduced-motion` and provide a reduced-motion mode.
- Do not autoplay sound or motion-heavy media.
- Avoid rapidly moving feed content or controls that shift while the user tries to select them.

## 4. Colour and typography

- Validate text contrast for all states, including selected, disabled, hover and error.
- Do not use Chilli alone to mean negative; include a label/icon.
- Support browser text scaling and zoom to 200% without loss of functionality.
- Prevent long food/canteen names from overlapping prices or action buttons.

## 5. Responsive testing matrix

Test at minimum:
- 320–360px narrow phones.
- 390–430px typical phones.
- 768px tablets.
- 1024px small laptop/tablet landscape.
- 1280–1440px desktops.

Also test:
- Landscape orientation.
- Short viewport height.
- Browser zoom.
- Keyboard-only use.
- Screen-reader navigation.
- Slow 3G/weak mobile network simulation.

## 6. Low-data behaviour

- Lazy-load images below the fold.
- Use compressed thumbnails in the feed and load larger images only on detail view.
- Use skeletons sparingly; do not animate them continuously under reduced-motion settings.
- Make menu text useful when images fail.
- Paginate rather than preloading the entire menu.
- Provide a clear offline/retry state and label cached data with its last update time.
