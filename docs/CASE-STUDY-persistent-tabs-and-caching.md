# Case study: smooth persistent tabs without redundant Supabase reads

This documents the Dashboard / Reports / History tab stutter, the wrong turns, the final fix and the transferable lessons. See also ADR-090 in `docs/DECISIONS.md`.

## Symptoms

- Switching between Dashboard, Reports and History tabs looked like **forward → back → forward** in a few milliseconds.
- Later the motion was smooth but the selected glass pill still **stuttered** on link tabs.
- Separate tab groups (Pending/Saved/All, chart ranges, report periods) also needed the same TabBar spring/lens behavior.
- Next dev overlay reported:
  - `URL data outside of Suspense` on `/reports` (`instant-shell-url-data`)
  - `Could not validate "instant"` caused by `NEXT_REDIRECT` from the layout
  - A console warning `A component that acts as a button expected a native <button>` from Base UI.

## Root causes (what was actually wrong)

### 1. The pill animation state was page-local, not route-shared
`AppHeader` and `GlassTabs` were rendered by each page (`/`, `/reports`, `/history`). Navigating to another route unmounted the old header/pill and mounted a new one. The spring state could not continue across the route change.

### 2. Pointer preview + release/navigation raced
On `pointerdown` we intentionally moved the pill toward the pressed tab (TabBar anticipation). On pointer release, if we re-settled to the old page's `data-active`, the pill sprang back to the previous tab; then the new route mounted and moved it forward again. That is the fast **switch → back → switch**.

### 3. Mutations called `router.refresh()`, but the pill was custom
The original Liqui `TabsIndicator` used Base UI CSS variables and a CSS transition. Replacing it with the TabBar lens (`GlassTabPill`) meant active-tab changes had to settle a spring. `MutationObserver` must follow real `data-active` changes; release inside the pressed tab must **not** immediately settle to the old active tab.

### 4. The custom pill looked less glassy than the old indicator
The old indicator was a full `LiquiGlass` surface (blur/tint/refraction/specular). TabBar's pill assumes it sits inside a glass bar and at rest is mostly a flat highlight with the lens nearly closed. Dropped into our flat groove, it looked like a frosted grey capsule. We restored the glass layers on the pill itself: `--lq-tint`/`--lq-tint-deep` gradient, backdrop blur/saturation + refraction filter, specular rim, stronger resting lens, press-driven fill/tint thinning.

### 5. Every route re-fetched shared data and repainted the shell
`/`, `/reports` and `/history` each called `requirePageAccess` and loaded the same active challenge + entries from Supabase. Even after layout persistence, each page render would still have fetched DB data and re-rendered differently. Webhooks weren't the right tool: they invalidate server-side caches on DB changes; they don't fix route-local component state or tab-switch reads.

### 6. Next.js 16 Cache Components + Partial Prefetching rules
The app has `cacheComponents: true` and `partialPrefetching: true`:

- `await searchParams` at the top of a Server Component page triggers `instant-shell-url-data`. URL data must be read inside `<Suspense>` (or through `useSearchParams` in a Client Component inside Suspense).
- Calling `redirect()` inside a layout's Suspense shell makes Next's instant-navigation validator report a `NEXT_REDIRECT` as a validation failure (Next 16 issue #98711). A layout must render `{children}`; auth/no-challenge redirects should not be thrown from the layout shell. We use a client `SectionsRedirect` gate and `export const instant = false` on the section layout.

## Wrong turns worth remembering

- Only changing `transition-[transform,opacity]` to `transition-[translate,scale,opacity]` fixed the CSS property mismatch but not the real request-layout/remount problem.
- Trying to make the glass indicator behave like TabBar by just swapping in the pill engine fixed press feedback but lost the glassy rest look because TabBar's optics were tuned for a glass bar.
- Adding `nativeButton` to a Base UI `MenuItem` after removing its `render={<button/>}` made Base UI warn: `nativeButton` is only valid when the rendered element really is a native `<button>`.
- React Query on its own does not make route transitions smooth if the persistent shell still unmounts; the layout and cache are two separate fixes.

## Final architecture

### Persistent section shell
- `src/app/(sections)/layout.tsx` wraps `/`, `/reports`, `/history` with:
  - one `.app-ambient` shell
  - persistent `AppHeader` (`HeaderNavLinks` / `HeaderMobileTabs` use `usePathname()` to derive active section)
  - `SavingsProvider` (TanStack Query cache)
  - shared `AppFooter`
- `src/app/(sections)/page.tsx`, `(sections)/reports/page.tsx`, `(sections)/history/page.tsx` render views only.
- The persistent `GlassTabs` instance lets the same `GlassTabPill` spring continue as `usePathname()` changes; pointer preview + active confirmation no longer reset it.

### Shared TanStack Query cache
- `SavingsProvider` seeds `["savings-sections"]` with `SectionsBootstrapData` loaded once by the layout:
  - active challenge + entries
  - challenge list, greeting, deletion status, milestone acknowledgements
  - `updatedAt`
- `staleTime: 30_000`, `refetchOnWindowFocus: true`, `retry: 1`.
- `loadSectionsDataAction` server action refetches fresh bootstrap data on focus (still auth/RLS protected).
- Mutations keep their existing server actions and `router.refresh()`; refreshed layout props sync into the Query cache via `queryClient.setQueryData`, updating every section view without remounting the shell.
- Reports reads range/period from `useSearchParams` against cached entries; no DB query per period/range switch.
- Auth-disabled routes preserve redirect/welcome behavior; the layout uses `SectionsRedirect` + `export const instant = false` to satisfy Next instant validation.

### TabBar motion + glass appearance
- `GlassTabPill` adopts TabBar's spring physics: move, velocity stretch, press swell (capped to fit the 44px pill inside the 50px track), fill thinning, lens opening.
- Release inside the pressed tab keeps the pill there while activation/navigation confirms; outside release/cancel settles back. `place()` ignores duplicate targets.
- Pill keeps `--lq-tint`/`--lq-tint-deep` glass tint, blur/saturation/refraction, specular rim and press-driven tint thinning.
- Existing widths, heights, placement, radius and equal-width grid are unchanged.

## Verification performed

- Typecheck, lint, 85/85 tests and production build pass.
- Next dev unauthenticated `/`, `/reports`, `/history` redirect to `/login` with no console/overlay errors.
- Frame-sampled pill position across real route navigation: monotonic movement, 0 reversals; final x/width match active tab.
- 390px/1024px light/dark previews confirmed glassy rest/pressed states and no overflow.
- Owner manually confirmed section switching feels snappy.

## Interview-ready takeaways

1. **Preserve state at the right boundary.** In App Router, layouts persist; pages don't. If navigation cuts an animation, check whether the animated component lives inside the page or a shared layout.
2. **Separate animation state from data cache.** Persistent layout fixes UI continuity; TanStack Query fixes repeated reads and freshness. Neither replaces the other.
3. **A race is often two writes to different sources of truth.** We had `pointerdown` preview, old `data-active`, route mount, and `MutationObserver` all settling one spring. Deduplicate commands by target and keep one source of truth (`data-active` / route value).
4. **Copying a component's visuals isn't enough; copy its assumptions.** TabBar's pill optics assumed a glass bar; on a flat groove we had to restore glass layers/resting lens. Also use `lens={false}` when a slider/lens sits on another glass surface (as the Liqui docs note).
5. **Read framework error messages literally.** `instant-shell-url-data` = URL data outside Suspense; layout `redirect()` inside Suspense = validation false positive in Next 16; fix with `useSearchParams` behind Suspense and a client gate/`instant = false` where appropriate.
6. **Cache keys and auth scope.** Query cache is per browser session and provider instance; RLS-protected server action supplies data; sign-out/new user must not reuse another user's cache.
7. **Measure with a timeline, not just screenshots.** Sampling pill `x` per frame showed the monotonic trajectory and proved the bounce was gone.

## Files changed

- `src/app/(sections)/layout.tsx`, `page.tsx`, `reports/page.tsx`, `history/page.tsx`, `actions.ts`
- `src/components/savings/SavingsProvider.tsx`, `SectionsRedirect.tsx`, `DashboardView.tsx`, `HistorySection.tsx`, `HeaderSections.tsx`, `AppHeader.tsx`
- `src/components/reports/ReportsSection.tsx`
- `src/components/ui/GlassTabPill.tsx`, `GlassTabs.tsx`
- `src/lib/savings/sectionsData.ts`, `src/lib/types.ts`
- `docs/DECISIONS.md` ADR-090

## Follow-up: neutral session gate

`SectionsRedirect` originally rendered the dashboard skeleton while `router.replace` ran. It now renders a compact centered "Checking your session..." status (`role="status"`) instead, so unauthenticated visits do not flash fake page content. Load failures use route-aware `SectionsLoadError` copy and retry targets. See ADR-093.

## Follow-up: iOS lift lens and cross-browser refraction (ADR-098)

The first scrub release moved the pill and previewed tabs, but it still looked like a tinted capsule sliding behind the labels: the pill was below the text (`z-0` vs `z-1`), only scaled uniformly inside the 50px track, and relied on Chromium-only `backdrop-filter: url(#...)` for refraction.

### What changed

- **Lift state:** a dedicated `lift` spring (820/56) drives the pill from 44px to 58px local height (+18px width), the bar wrapper to 1.05x, and the `--bar-lift` track highlight. Release holds the lens for 180ms so quick taps still show the bubble. The pill moves above the labels only while lifted, keeping keyboard focus rings visible at rest.
- **Lens copy:** `GlassTabs` renders a non-interactive copy of the tab row (`lensContent`) inside `GlassTabPill`. The copy sits on an opaque `--lq-track-solid` plate, is clipped to the capsule, and is run through the existing SVG `LensFilter` via CSS `filter: url(#...)` — supported by Chromium, WebKit and Firefox. Each paint inverse-transforms the copy so the lift scale cancels: labels stay 1:1 in place and the lens bends them instead of zooming them. Labels inside the lens use full ink at 1.12x; the rim's dispersion splits them into colour fringes as the capsule crosses them.
- **Rest stays Liqui:** at rest the copy is hidden (`visibility: hidden`) and the pill renders only the original blur/saturate, tint gradient and rim behind the labels. Reduced-transparency, solid-surface and forced-colors modes hide the copy lens.
- **Pointer mapping:** because the wrapper scales 1.05 while pressed, `GlassTabs` maps pointer coordinates into the track's unscaled layout coordinates (`listLocalX`) on every move and release. That keeps pill tracking, tab preview and release targeting correct even while the bar is growing or shrinking.

### Verification

- Chromium interaction suite: 14 combinations (390/768/1024px, light/dark, mouse/touch, reduced-motion passes) plus non-active-start and touch-cancel checks. Hold/drag/preview/release/cancel/click/keyboard/vertical-scroll all passed; mid-drag bounds account for the 1.05 bar scale.
- Playwright WebKit 27.2 and Firefox 157: hold → drag → settle → click passed in light and dark; screenshots confirmed the SVG filter genuinely renders refracted, colour-fringed labels in both engines.
- 320px and 1440px hold checks: pill stays within the viewport (`left` ~2.5px at 320px), `document.scrollWidth` equals the viewport, and no horizontal overflow appears.
- Reduced-transparency, `data-glass-solid` and forced-colors CSS states checked in Chromium; the copy lens hides and the pill still expands with accessible labels.
- Known limit: the lens plate uses a solid groove composite; over strongly tinted glass cards the plate may differ slightly from the live groove.

### Takeaway

True refraction is not a `backdrop-filter` trick on Safari. Rendering a filtered copy of the row inside the moving lens, and cancelling the lens transform on that copy, gives the same optical result across engines — and it makes the lens's content explicit, so the scene can be tuned without depending on browser-specific backdrop sampling.
