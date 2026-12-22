# Design

## Context

- The mouth (`mouth.ts`) is a modelled open smile: a lens-shaped opening defined by `shape(k)` (`top`, `halfWidth`, `upper`, `lower`, `lift`), cut out of the head skin by a fragment `discard` whose constants are **baked into the shader string** (`mouthCut(k)`), plus four meshes (cavity, teeth, tongue, rolled lips) all generated from the same `rim(s, t)`. Nothing about it can animate today.
- `Avatar.tsx` drives a periodic two-eye blink (`t % 4 > 3.85`) by scaling each eye's `lid` group, and eases a gaze towards the cursor. There is no notion of an expression.
- `AvatarView` paints `public/avatar.png` first and fades in one lazy `AvatarCanvas` (r3f, `frameloop` paused while off-screen via IntersectionObserver, `FpsGuard` demotes slow devices). `capability.ts` keeps reduced-motion / weak devices on the still.
- The avatar is rendered inside `Hero.tsx` only, with an entry animation (`animate-avatar-enter`) and a bottom mask. Home sections are `Container id="…"` blocks that start with `SectionHeading` (Contact has its own heading).
- Several sessions edit the avatar files in parallel (see AGENTS.md): edits must be small and targeted.

## Goals / Non-Goals

**Goals:**
- Animatable mouth with one scalar `open ∈ [0,1]` (0 = closed resting smile, 1 = today's open smile) that stays watertight at every value.
- An expression layer that is pure, deterministic and unit-testable, decoupled from both three.js and the DOM.
- One avatar instance (one canvas, one WebGL context) shared by every home section.
- Travel animations that run on the compositor (transform/opacity), not per-frame React renders.

**Non-Goals:**
- Avatar on routes other than `/` (later change; the anchor mechanism is reusable).
- Lip sync, speech, eyebrow/head gestures, new traits in `profile.mdx`.
- Changing the capability heuristics or the FPS guard thresholds.

## Decisions

### 1. Mouth: morph targets between a closed and an open shape, skin cut driven by uniforms
Build each mouth part twice from `shape()` with **identical topology**: once for the open shape (today's values) and once for a closed shape (same `halfWidth`/`lift`, `upper` and `lower` shrunk to ~0.002 so the rim degenerates to a soft smiling line; teeth pushed up behind the upper lip, tongue sunk back). The open geometry is the base; the closed one is stored as a morph target, and `morphTargetInfluences[0] = 1 - open`. The skin cut moves from baked constants to uniforms (`uW`, `uY0`, `uHt`, `uHb`, `uBend`) interpolated with the same `open`, and is skipped entirely below `open ≈ 0.02` so a closed mouth has no sliver hole. `customProgramCacheKey` no longer includes `k` changes per frame; only per trait (`beard`).
- *Alternative*: scale the mouth group on y. Rejected: it flattens the lips' round cross-section and the teeth/tongue, and does not move the skin cut.
- *Alternative*: separate closed-lips mesh cross-faded with the open mouth. Rejected: two transparent layers on the face would show seams and double lips mid-fade.
- The beard texture's mouth clearance (`mouthDistance`) keeps using the **open** shape so the beard never grows into the opening.
- Smile also nudges the cheeks: lids scale to ~0.85 (a slight "smiling eyes" squint) proportional to `open`.

### 2. Expression scheduler as a pure module (`expressions.ts`)
A small state machine: `createExpressions({ rng, now })` with `trigger('smile' | 'wink', source)` and `sample(t) → { open, lidL, lidR }`. It owns: smile envelope (ease-in ~300 ms, hold, ease-out; re-triggers while smiling extend the hold instead of restarting), wink (one random side, ~350 ms), irregular blink (2.5–6 s, suppressed during a wink), spontaneous smile/wink (every 8–20 s, min 6 s apart), and a greeting cooldown (≥ 4 s between arrival greetings). `rng` and `now` are injected so Vitest can cover timing rules without three.js. `Avatar.tsx` only calls `sample()` inside its existing `useFrame` and applies the values; when `animate` is false it samples nothing (resting face), so the screenshot page and the still stay deterministic.

### 3. Page → canvas events through a tiny module-level channel
`avatarEvents.ts`: `emit(kind)` / `subscribe(fn)`, no React context (the canvas lives in a lazy chunk and a separate r3f reconciler). Producers: one delegated `click` listener on `document` (capture phase) that emits `smile` when `event.target.closest('a,button,[role=button],summary,input[type=submit]')` matches — `click` also fires for keyboard activation of links/buttons, so keyboard users are covered; the companion emits `greet` on arrival. The `Avatar` subscribes and forwards to the scheduler **only while its frameloop runs**; events received while paused are dropped, not queued (spec: no delayed bursts).

### 4. Companion: one stage positioned over anchors in page coordinates
- `AvatarAnchor` (`id`, `variant`, `inline`) renders an empty, `aria-hidden` box. Hero keeps its current column, always reserved, with an anchor in place of `AvatarView`. Section anchors (7 rem, 5 rem on mobile) sit before the title in `SectionHeading` (`avatar` prop); Contact's sits above its centred heading. Each section's root is marked `data-avatar-section`.
- **Heading pushed on arrival** (requested during implementation): a section anchor has a fixed height but zero width until the avatar is docked or flying to it; then its width and right margin transition open over the flight's duration and ease, sliding the heading right while the avatar comes in, and close again when it leaves. The measured box is an absolutely positioned inner slot at the final size, so the FLIP target is right while the anchor is still opening. Height never changes, so nothing below moves (Contact: fixed spot, width only, nothing beside it to push).
- `AvatarCompanion` is rendered once by the home page, in a `relative` wrapper around the sections, and holds the single `AvatarView` in an **absolutely positioned stage** (`pointer-events: none`, `aria-hidden`). Because it is in document flow coordinates, a docked avatar scrolls with the page for free; no per-scroll JS.
- **Current section**: an IntersectionObserver on the anchors' sections with a centre band (`rootMargin: '-45% 0px -45% 0px'`), so exactly one section is "current" at a time; at the very bottom of the page the last section is current (a short Contact never reaches the middle). Hash/deep links resolve the same way after the browser's scroll.
- **Dwell** (requested during implementation): past the first placement, a candidate section only becomes current after 800 ms without scrolling (the timer restarts on every scroll event), so headings are not pushed while the visitor scrolls past and a fast scroll goes straight to the final section.
- **Travel (FLIP)**: on a change of current anchor, measure the new anchor's rect relative to the wrapper; set the stage's layout box (left/top/width/height) to the new anchor at once, then apply an inverse `transform: translate() scale()` that puts it visually back on the old anchor, and transition the transform to `none` (~700 ms, same ease as `avatar-enter`). Only one layout change and one canvas resize happen, at the start; the flight itself is pure compositor work. A new target mid-flight restarts FLIP from the stage's current visual rect (`getBoundingClientRect`), so fast scrolling goes straight to the last section.
- Re-measure on `ResizeObserver` (wrapper and anchors) and after fonts/images load; no transition for re-measures.
- **Arrival**: on `transitionend` (or immediately with no travel), emit `greet` → the scheduler picks wink or smile, subject to the greeting cooldown.
- **Hero entry**: the existing `animate-avatar-enter` keyframes move from the Hero column onto the stage for the initial Hero dock only.
- *Alternative*: fixed-position stage that tracks anchors with rAF on every scroll. Rejected: per-frame layout reads and visible lag behind native scrolling.
- *Alternative*: one `AvatarView` per section. Rejected: several WebGL contexts and shader compiles; violates "single avatar".

### 5. Canvas sizing and visibility
`AvatarCanvas` already uses `resize: { offsetSize: true }`, so the canvas reads the stage's layout size and ignores the FLIP transform. The resize happens once per travel at the start; at the destination size the hero framing (z 3.6, fov 35) is kept, so the bust reads the same at every anchor. `AvatarView`'s IntersectionObserver keeps pausing the loop when the stage is out of view; IntersectionObserver sees the FLIP transform, so a flying avatar counts as visible and never freezes mid-air. r3f sets `pointer-events` inline on its elements, so the stage forces `pointer-events: none !important` on every descendant. The bottom mask is a hero-only class; section anchors use a round tile (`rounded-full`, soft surface background) so the small bust doesn't look cut.

### 6. Reduced motion and static fallback
Reduced motion: the stage still follows the current anchor, but moves without a transition (`transition: none`) and with no entry animation; the still is shown (existing `capability.ts` behaviour). The still image's `alt` becomes empty: the avatar is decorative here and the owner's name is already the page's `h1`.

### 7. Still image
Re-capture `public/avatar.png` with `open = 0` using the existing throwaway-page procedure (AGENTS.md). One still is enough for both sizes (`object-contain`, 640 px source).

## Risks / Trade-offs

- [Morphed lips intersect the skin or show a gap at small `open`] → interpolate the cut uniforms and the morph from the same `open`, cover the rim with the lips at every value, and screenshot `open` = 0, 0.15, 0.5, 1 in hero and narrow-fov close-up.
- [Closed mouth looks flat or sad with the beard] → keep `lift` in the closed shape and check both with and without beard and on dark skin (AGENTS.md views).
- [Canvas resize at take-off causes a one-frame flash] → resize happens while the stage is visually on the old anchor via the inverse transform; verify by recording frames over the take-off in headless Chrome; if it flashes, keep the canvas at the largest anchor size and scale down with CSS instead (costlier but flash-free).
- [Avatar overlaps content during flight] → the stage is `pointer-events: none` and flights are short; anchors reserve room so the docked state never overlaps.
- [Click smiles feel spammy] → hold-extension and spontaneous-expression spacing in the scheduler; tune constants after a manual pass.
- [Parallel sessions editing `Avatar.tsx`/`mouth.ts`] → expression logic lives in new files; edits to shared files are small and re-read just before editing; check `public/avatar.png` at the end.

## Migration Plan

Pure front-end change behind no flag. Rollback = revert the commit (anchors and companion are additive; Hero returns to rendering `AvatarView` directly).

## Open Questions

- Exact anchor sizes and whether the Contact anchor sits left or right of its heading: tune visually during implementation.
