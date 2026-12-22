# Proposal

## Why

The first visit opens on a blank page, then a bare "Loading…" line while the layout and page chunks load, and then the portfolio appears all at once. The hero's staggered entrance and the avatar's fly-in often run while that is still happening, so the visitor misses them. Route changes that have to fetch a page chunk show the same "Loading…" line. The jumps feel abrupt and unfinished.

## What Changes

- A branded loading screen (the name's initials and a thin progress line, in the site's gradient) painted straight from `index.html`, before any JavaScript runs, in the visitor's theme (light or dark).
- The loading screen stays until the first page is rendered and the fonts are loaded (and, on the home page, the avatar's still image is decoded). It stays on screen for a short minimum time so it does not flash, and for no longer than a maximum time. Then it leaves with an animated exit (fade with a slight scale and blur) instead of disappearing.
- The hero's entrance animations (text stagger, avatar fly-in) and a new navbar entrance wait for the loading screen to start leaving, so it crossfades into the portfolio.
- The "Loading…" text fallback is removed. While a later navigation waits for a page chunk, a slim gradient progress bar shows at the top of the viewport, only if the wait is longer than a short delay.
- After the first load, the other pages' chunks are prefetched while the browser is idle, so later navigations rarely wait.
- The route enter animation becomes softer: a fade with a small lift and blur instead of an opacity-only fade.
- With `prefers-reduced-motion: reduce`, the loading screen only fades, and the other entrances are not animated.
- If the app fails to start, the loading screen still goes away (error page, not-found page, or a safety timeout in `index.html`).

## Capabilities

### New Capabilities
- `page-transitions`: the first-load loading screen and how the site moves from it into a page and from one page to another.

### Modified Capabilities
<!-- none: openspec/specs/ has no specs yet -->

## Impact

- `index.html`: inline loading-screen markup, styles and safety timeout.
- New `src/lib/splash.ts` (readiness and dismissal) with a unit test; new `src/components/RouteFallback.tsx` (top progress bar).
- `src/main.tsx` (fallback), `src/components/layout/Layout.tsx` (dismiss + prefetch), `src/components/layout/Navbar.tsx` (entrance class), `src/components/RouteError.tsx` and `src/pages/NotFound.tsx` (dismiss), `src/index.css` (keyframes, pausing entrances while the screen is up).
- No new dependencies. The avatar model and `public/avatar.png` are not changed.
