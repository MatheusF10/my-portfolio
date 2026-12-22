# Design

## Context

- `index.html` already runs an inline script before first paint that sets `.dark` on `<html>`. Nothing else is painted until the JS bundle has loaded and the router has fetched the lazy `layout.tsx` and page chunks. `FileRouterProvider` (ts-file-router) wraps **every** route element in its own `<Suspense fallback>`, and `src/main.tsx` passes a `<p>Loading…</p>` fallback.
- Entrances are CSS animations with `both` fill: `animate-fade-up` (hero stagger, `PageShell` header), `animate-avatar-enter` (the `AvatarCompanion` stage, only when it docks on the hero first), and `animate-page-enter` (opacity-only fade on `<main>`, keyed by pathname). `Reveal` uses an IntersectionObserver plus transitions. They all start the moment React mounts them, which on a first load is while the visitor still sees a blank or "Loading…" screen.
- The avatar still (`public/avatar.png`) is painted first and the 3D canvas fades in over it later (`AvatarView`), so the still is what the hero needs before it is revealed.
- Vitest runs without a DOM: only pure helpers can be unit-tested.
- Other sessions edit `Layout.tsx`, `Navbar.tsx` and the avatar files at the same time (see AGENTS.md): edits there must be small.

## Goals / Non-Goals

**Goals:**
- The loading screen is plain HTML/CSS in `index.html`, so it needs no JS to appear and appears in the right theme.
- One small, framework-free module owns "when is the app ready" and "dismiss the screen", callable from anywhere and idempotent.
- Existing entrance animations are reused and only *held* while the screen is up; no component needs to know about the splash except the ones that signal readiness.

**Non-Goals:**
- Exit animations for the page being left (crossfading two routes would need the View Transitions API; see Decisions).
- Waiting for the 3D avatar: it keeps fading in over the still as today.
- Changing the avatar model or re-capturing `public/avatar.png`.

## Decisions

1. **Splash markup and styles inline in `index.html`.** A `<div id="splash">` right after `<body>` with an inline `<style>`: the initials (system font, since Geist is not loaded yet) inside a soft gradient ring, and a thin indeterminate progress line. Colours are literal values of the existing tokens (`--background`, `--grad-1..3`) for light and `html.dark`, with a "keep in sync with src/index.css" note, like the theme script. While `html.splash-active` is set the inline style also sets `overflow: hidden` on `<html>`, so the page behind cannot scroll and no scrollbar shows. A `<noscript>` rule hides the screen, since without JS nothing would dismiss it. *Alternative:* render it from React: rejected, it would only show after the bundle is parsed, which is the gap being fixed.

2. **Holding the entrances with one class.** The theme script also adds `splash-active` to `<html>`. `src/index.css` sets `animation-play-state: paused` on `.animate-fade-up`, `.animate-avatar-enter`, `.animate-page-enter` and the new `.animate-nav-enter` while `html.splash-active` is present. With `both` fill a paused animation shows its `from` frame (invisible), so content is hidden behind the splash and starts exactly when the class is removed. `Reveal` gets a one-line guard: it reveals only after `whenSplashGone()` resolves. *Alternative:* delay mounting the app until ready: rejected, it would delay the work (chunks, avatar build) the splash is there to hide.

3. **Readiness = first route rendered + fonts (+ avatar still on `/`).** `src/lib/splash.ts` exports `routeLoading()` (returns an `end` function) and `dismissSplash()`. A `RouteFallback` component, passed as the router fallback, calls `routeLoading()` on mount and `end` on unmount. `Layout`'s mount effect calls `dismissSplash()`, which waits until no route is loading, then `document.fonts.ready`, then (only when the path is the home page) decodes `avatar.png`, all raced against the 4 s cap. Child effects run before parent effects, so a page still suspended in the same commit is already counted when `Layout`'s effect runs. `NotFound` and `RouteError` call `dismissSplash()` too, since they render outside `Layout` or instead of it. *Alternative:* calling dismiss from every page: rejected, easy to forget on new pages.

4. **Timing as a pure function.** `splashExitDelay({ now, readyAt, min: 600, max: 4000 })` returns how long to wait, measured from `performance.now()` (navigation start). It is unit-tested; the DOM glue is not.

5. **Exit.** `dismissSplash()` removes `html.splash-active` (entrances start) and adds `.leaving` to `#splash` in the same frame. The background fades over 700 ms on a symmetric ease-in-out curve while the content scales to 1.06 and blurs to 8 px over 800 ms on a soft ease-out, with `pointer-events: none` immediately. Strong ease-out curves were tried first and made the exit read as a cut (most of the change in the first ~150 ms). On `transitionend` (or a 1 s fallback timer) the node is removed. The inline script sets an 8 s safety timer that does the same, so a bundle that never runs still reveals the page.

6. **Route change.** Two animations on `<main>`: `page-enter` (opacity + 8 px lift, 600 ms, ease-out) and `page-enter-blur` (8 px → 0, 900 ms, ease-in-out) so the focus settles gently instead of snapping. Both use `backwards` fill only: Chrome interpolates a `none` end keyframe as `blur(0)` / an identity matrix, and a retained end frame would keep `<main>` a containing block for fixed descendants (seen in the first capture). *Alternative:* `viewTransition` on links (React Router supports it with the data router ts-file-router creates): deferred, because every link across the site would need the prop and a lazy route would be captured in its fallback state.

7. **Progress bar without timers.** `RouteFallback` renders a fixed 2 px gradient bar at the top. Its CSS animation has a 150 ms delay with `both` fill, starting from opacity 0, so short waits never show it and no JS timer is needed. It only appears for later navigations; on first load the splash covers it.

8. **Prefetch.** Called once from `src/main.tsx` (importing `routes` into `Layout` would be circular); after the splash has left, `prefetchRoutes(routes)` walks the generated `routes` object (pure `collectRouteImports`, unit-tested) and calls each `import()` one at a time in `requestIdleCallback` (falling back to `setTimeout`). It skips everything when `navigator.connection.saveData` is set.

9. **Reduced motion.** In the inline style, under `prefers-reduced-motion: reduce`, the exit transitions opacity only and the progress line does not move. In `index.css` the old `:root { --animate-*: none }` overrides had no effect, because `@theme inline` copies the values into the utilities; they are replaced by rules on the `.animate-*` classes themselves (`page-enter` becomes a plain fade).

## Risks / Trade-offs

- [Splash colours drift from the tokens in `index.css`] → keep-in-sync comment next to both, same as the theme script.
- [A future entrance animation is not in the paused list and plays behind the splash] → the list lives next to the `--animate-*` tokens in `index.css`, with a comment.
- [The 600 ms minimum slows down very fast loads] → it is short and ends in a crossfade; repeat visitors with a warm cache see it for the minimum only.
- [`document.fonts.ready` or image decode hang] → everything is raced against the 4 s cap, and the inline 8 s timer covers a stuck bundle.
- [Prefetch spends bandwidth the visitor may not need] → idle-time only, one chunk at a time, skipped with Save-Data. Page chunks are small; the 3D avatar chunk is not a route and is not prefetched by this.

## Migration Plan

Front-end only, shipped with the normal build. Rollback is reverting the commit; no data or config migrates.
