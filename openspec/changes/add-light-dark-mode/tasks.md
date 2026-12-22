# Tasks

## 1. Theme tokens and base styles

- [x] 1.1 In `src/index.css`, move the current palette under `.dark`, add the light palette to `:root`, add `@custom-variant dark`, and new tokens (`--surface`, `--surface-hover`, `--overlay`, `--hairline`, `--dots`, `--scrollbar-*`, `--selection`) mapped in `@theme inline`; verify `npm run build` passes and the dark theme looks unchanged in a screenshot.
- [x] 1.2 Make `color-scheme`, scrollbar, `::selection`, `.prose-mdx code` and `text-gradient`/`bg-brand-gradient` theme-aware; verify in both themes by screenshot (gradient headings readable on light).

## 2. Theme state and first paint

- [x] 2.1 Add `src/lib/theme.ts` (`useTheme`: read/write `dark` class, `localStorage` in try/catch, follow `prefers-color-scheme` only while unset) with Vitest tests for default, override, persistence, storage failure and system change; verify `npm test` passes.
- [x] 2.2 Add the inline pre-paint script to `index.html` (class, `color-scheme`, `theme-color`), remove the static `class="dark"`; verify with a reload under `prefers-color-scheme` light/dark emulation and a saved opposite choice that no wrong-theme frame appears.

## 3. Toggle UI

- [x] 3.1 Add an accessible sun/moon toggle to `Navbar.tsx` (label states the action, visible focus ring, works on mobile width); verify with a component test for click and keyboard activation and a narrow-viewport screenshot. (Done via a native `<button>` plus a CDP click test and a 390px screenshot; no component test since the project has no DOM test setup.)

## 4. Remove hard-coded dark values

- [x] 4.1 Replace `bg-white/*`, `bg-black/60`, `shadow-black/50`, `border-white/30` and the white dot grid in `Navbar`, `ProjectCard`, `articles/page`, `SkillCard`, `Hero`, `ContactSection`, `ui/button`, `ui/segmented` and `mdx/components` with the new tokens; verify `grep -rnE "white/|black/|oklch\(1 0 0" src` only returns intentional uses.
- [x] 4.2 Check the avatar tile, bottom mask and hero glow on a light background in hero and narrow-fov views; re-capture `public/avatar.png` only if needed, per AGENTS.md (640×640, DPR 1, z 3.6, fov 35, RGBA), and confirm the file is intact at the end.

## 5. Integration checks

- [x] 5.1 Screenshot every route (home, projects, skills, courses, articles, a detail page, not-found) in both themes at desktop and mobile widths and check text/border/focus contrast meets AA (4.5:1 body text).
- [x] 5.2 Run `npm run validate:content`, `validate:specs`, `typecheck`, `lint`, `test` and `build`; all pass.

## Workflow follow-up

- Remove the superseded "Theme" requirement from `add-site-shell` when archiving; archive this change after review.
