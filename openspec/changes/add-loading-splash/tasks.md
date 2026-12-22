# Tasks

## 1. Splash readiness module

- [x] 1.1 Create `src/lib/splash.ts` with the pure `splashExitDelay` and `collectRouteImports` helpers, and add `src/lib/splash.test.ts` covering: ready before the 600 ms minimum, ready between min and max, never ready (4 s cap), and collecting every page/layout import from a nested routes object; verify with `npm test`
- [x] 1.2 Add the DOM glue to `src/lib/splash.ts`: `routeLoading()`, `dismissSplash()` (wait for routes, `document.fonts.ready`, avatar still decode on the home path, raced against the cap; remove `html.splash-active`, add `.leaving`, remove the node after `transitionend` or 1 s), `whenSplashGone()` and `prefetchRoutes()` (idle, sequential, skipped on Save-Data); verify with `npm run typecheck` and `npm run lint`

## 2. Loading screen in index.html

- [x] 2.1 Add the `#splash` markup and inline styles (initials in a gradient ring, indeterminate progress line, light and `html.dark` colours from the tokens, exit transition, reduced-motion variant, a `<noscript>` rule that hides it) and a keep-in-sync note in `index.html` and `src/index.css`; verify by loading the dev server with the app bundle blocked, in both themes, and seeing the splash fill the viewport
- [x] 2.2 Extend the inline theme script to add `splash-active` to `<html>` and set the 8 s safety timer; verify with the app bundle blocked that the splash fades out after 8 s

## 3. Hand-off and route transitions

- [x] 3.1 In `src/index.css`: pause `.animate-fade-up`, `.animate-avatar-enter`, `.animate-page-enter`, `.animate-nav-enter` under `html.splash-active`; add `nav-enter` keyframes and token; change `page-enter` to fade + 8 px lift + 6 px blur ending on `transform: none; filter: none`; add `route-progress` keyframes with a 150 ms delay; add `nav-enter` to the reduced-motion overrides; verify with `npm run build`
- [x] 3.2 Create `src/components/RouteFallback.tsx` (registers with `routeLoading()`, renders the fixed top gradient bar) and use it as the router fallback in `src/main.tsx` in place of the "Loading…" text; verify that `grep -r "Loading…" src` finds nothing
- [x] 3.3 Call `dismissSplash()` from a mount effect in `src/components/layout/Layout.tsx` and `prefetchRoutes(routes)` from `src/main.tsx` (it waits for the splash itself), and `dismissSplash()` from `src/pages/NotFound.tsx` and `src/components/RouteError.tsx`; add `animate-nav-enter` to the navbar header in `src/components/layout/Navbar.tsx`; make `src/components/Reveal.tsx` reveal only after `whenSplashGone()`; verify with `npm run typecheck`, `npm run lint` and `npm test`

## 4. Visual verification

- [x] 4.1 Capture a headless-Chrome frame sequence of a cold load of `/` (dark and light) over the DevTools protocol, plus `/projects` and an unknown URL, and check: splash on the first frame, crossfade into the hero with the avatar flying in after the splash starts leaving, splash node removed afterwards, not-found page revealed
- [x] 4.2 Repeat the cold load of `/` with reduced motion emulated and check that the splash only fades and nothing lifts or blurs; navigate to `/articles` with network throttling and check the top progress bar appears and no text placeholder is shown
- [x] 4.3 Run the CI sequence (`validate:content`, `validate:specs`, `typecheck`, `lint`, `test`, `build`) and check that `public/avatar.png` was not changed by this work

## Workflow follow-up

- Human review before merge (CODEOWNERS + branch protection).
- Archive the change after it ships.
