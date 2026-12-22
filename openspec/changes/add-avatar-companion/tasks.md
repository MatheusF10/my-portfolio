# Tasks

## 1. Animatable mouth

- [x] 1.1 In `mouth.ts`, add a closed shape (same width/lift, near-zero upper/lower, teeth tucked up, tongue sunk) and build cavity, teeth, tongue and lips with identical topology for open and closed; store closed as a morph target on each geometry. Verify with a Vitest test that both shapes produce equal vertex counts and that the closed rim's height is ≤ 0.005.
- [x] 1.2 Replace the baked constants in `mouthCut` with uniforms interpolated by `open`, skip the discard below `open ≈ 0.02`, keep `mouthDistance` on the open shape, and expose a setter used by `Avatar.tsx`. Verify by typecheck and screenshots (throwaway page, `?open=` query) at `open` 0, 0.15, 0.5 and 1 in hero and narrow-fov close-up, with and without beard and on dark skin: no holes, no double lips, closed mouth shows no teeth.

## 2. Expression scheduler

- [x] 2.1 Add `src/features/avatar/expressions.ts` (pure, injected `rng`/`now`): smile envelope with hold extension, one-eye wink, irregular blink suppressed during winks, spontaneous expressions (8–20 s, min 6 s apart), greeting cooldown, smile squint. Verify with `src/features/avatar/expressions.test.ts` covering every scenario of `specs/avatar-expressions` that is about timing (repeated clicks, wink one eye, 30 s idle, blink irregularity, no queued events).
- [x] 2.2 Add `src/features/avatar/avatarEvents.ts` (emit/subscribe) with a unit test; in `Avatar.tsx` sample the scheduler in the existing `useFrame` (replacing the fixed `t % 4` blink), drive per-eye lids and the mouth `open`, subscribe to events only while animating and drop events while paused. With `animate={false}` the face stays at rest. Verify `npm test`, `npm run typecheck`, and a headless-Chrome frame sequence showing a smile and a wink.
- [x] 2.3 Add the delegated document `click` listener (links, buttons, `[role=button]`, `summary`, submit inputs) that emits `smile`. Verify in the real page with GPU flags that clicking a CTA makes the avatar smile and clicking plain text does not.

## 3. Companion stage and anchors

- [x] 3.1 Add `AvatarAnchor` and place anchors in `Hero.tsx` (replacing the inline `AvatarView`, same column size), `About`, `ProjectsSection`, `SkillsSection`, `LearningSection` (via `SectionHeading`'s `avatar` prop, before the title) and `ContactSection`, marking each section root `data-avatar-section`. Verify by screenshots at 390 px and 1440 px that the docked avatar never overlaps headings or cards.
- [x] 3.2 Add `AvatarCompanion` on the home page: one absolutely positioned, `aria-hidden`, `pointer-events-none` stage holding the single `AvatarView`; current-section detection with a centre-band IntersectionObserver; deep links dock directly. Verify by loading `/` and `/#contact` and checking (DOM query) that exactly one avatar exists and it sits on the expected anchor.
- [x] 3.3 Implement FLIP travel (layout box set once, inverse transform, ~700 ms transition, retarget from the current visual rect mid-flight), re-measure on resize without transition, keep rendering active during flights, emit `greet` on arrival, move the hero entry animation to the stage, give section anchors the round tile style, open the docked section's anchor so its heading slides right while the avatar flies in (and back when it leaves, height unchanged), and only change section after 800 ms without scrolling. Verify with a headless-Chrome recording of scrolling Hero → About → Projects and a fast scroll Hero → Contact (no stops in between, no take-off flash, greet on arrival, no greet spam when scrolling back and forth at a boundary).
- [x] 3.4 Reduced motion and static fallback: anchor changes without transition, no expressions, empty `alt` on the still. Verify with `prefers-reduced-motion` emulation and a SwiftShader run (still image follows anchors without flying), and that a button under a flying avatar still receives the click.

## 4. Still image and docs

- [x] 4.1 Re-capture `public/avatar.png` with the closed mouth (640×640, DPR 1, z 3.6, fov 35, RGBA) and confirm it is intact at the end of the work (parallel sessions).
- [x] 4.2 Update the avatar notes in `AGENTS.md` (expression scheduler, `?open=` view for checks, companion anchors) and the README's avatar section; verify the documented checks run as written.

## 5. Integration checks

- [x] 5.1 Screenshot the home page in light and dark themes at mobile and desktop widths with the avatar docked in each section; confirm other routes are unchanged.
- [x] 5.2 Run `npm run validate:content`, `validate:specs`, `typecheck`, `lint`, `test` and `build`; all pass.

## Workflow follow-up

- Archive this change after review, together with or after `add-3d-avatar`, so `avatar-expressions` and `avatar-companion` land next to `avatar-3d` in the main specs.
