# Proposal

## Why

The portfolio is dark-only. Visitors who prefer light interfaces (or read in bright environments) get no choice, and the site ignores the `prefers-color-scheme` signal. The design already uses CSS tokens (`--background`, `--foreground`, ...), so a second palette is cheap to add now, before more hard-coded dark values accumulate.

## What Changes

- Add a light palette to the design tokens in `src/index.css`; the dark palette stays the default look.
- The initial theme follows the system preference (`prefers-color-scheme`); a visitor can override it with a toggle in the navbar.
- The explicit choice persists in `localStorage` and wins over the system preference on later visits.
- An inline script in `index.html` applies the theme before first paint, so there is no flash of the wrong theme.
- Replace hard-coded dark-only values (`bg-white/*`, `bg-black/60`, `border-white/30`, `oklch(1 0 0 / ...)` dot grid, scrollbar and selection colours, `color-scheme: dark`, `<meta name="theme-color">`) with theme-aware tokens.
- Keep the 3D avatar on its own tile so the model and `public/avatar.png` stay valid in both themes (to be confirmed with screenshots).

## Capabilities

### New Capabilities
- `theme`: light/dark appearance: system default, manual override, persistence, flash-free first paint, and readable contrast in both themes.

### Modified Capabilities

(none: `openspec/specs/` is empty. The one-line "Theme" requirement in the unarchived `add-site-shell` change is superseded by `theme`; drop it from `site-shell` when archiving.)

## Impact

- `src/index.css` (tokens, scrollbar, selection, `color-scheme`), `index.html` (inline script, `theme-color`), `src/components/layout/Navbar.tsx` (toggle).
- Components with hard-coded dark values: `Navbar`, `ProjectCard`, `SkillCard`, `Hero`, `ContactSection`, `ui/button`, `ui/segmented`, `mdx/components`, `pages/articles/page`.
- New small module for theme state (hook + storage). No new dependencies.
- Out of scope: per-theme avatar re-render, a third "system" button state beyond the toggle (see design), theme-specific content.
