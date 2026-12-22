# Design

## Context

Colours already flow through CSS variables in `src/index.css` (`:root`, mapped by `@theme inline`), so Tailwind utilities such as `bg-background` follow whatever the variables hold. The site is dark-only: `index.html` has a static `class="dark"`, `html { color-scheme: dark }`, and several components hard-code dark-assuming values (`bg-white/10`, `bg-black/60`, `group-hover:border-white/30`, a white dot grid, scrollbar thumb gradients, `code` background). The avatar sits on its own `#c3c8f0` tile (`AvatarView`), independent of the page background. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- Theme switching purely through CSS variables on `<html>`; components never branch on theme in JS.
- No flash of wrong theme; works without hydration (this is a client-rendered SPA, so an inline script is enough).

**Non-Goals:**
- No theme library (e.g. `next-themes`); no per-theme avatar rendering; no more than two palettes.

## Decisions

1. **Mechanism: `class="dark"` on `<html>`, light as the base.** `:root` holds the light tokens and `.dark` overrides them; `@custom-variant dark (&:where(.dark, .dark *))` keeps Tailwind `dark:` utilities usable. Alternative: `data-theme` attribute, equivalent but `.dark` matches the existing `index.html` and shadcn conventions.
2. **Tokenise instead of sprinkling `dark:`.** Replace `bg-white/10`, `bg-white/5`, `bg-black/60`, etc. with new tokens (`--surface`, `--surface-hover`, `--overlay`, `--hairline`, `--dots`, `--scrollbar-*`, `--selection`) mapped in `@theme inline`. Fewer per-component conditionals, and one place to tune contrast. Alternative: `dark:` variants everywhere, rejected as noisy and easy to miss.
3. **State: a small `useTheme` hook with `useSyncExternalStore`.** Source of truth is the `dark` class on `<html>`; the hook reads it, writes the class, persists to `localStorage` (key `theme`, values `light|dark`, absent = system) inside try/catch, and subscribes to `matchMedia('(prefers-color-scheme: dark)')` while no choice is stored. Alternative: React context, unnecessary for one consumer.
4. **First paint: blocking inline script in `<head>`** that resolves storage → system → `dark`, sets the class, `color-scheme` and `<meta name="theme-color">`. It must stay tiny, dependency-free and error-safe (try/catch). The CSP, if any is added later, needs a hash for it.
5. **Toggle: a two-state icon button in the navbar** (sun/moon, `aria-pressed` or a label describing the action), placed after the nav links. A tri-state "system" option is deferred: choosing explicitly stores a value; clearing it is not exposed in the UI (see Open Questions).
6. **Avatar: keep the periwinkle tile in both themes.** It already isolates the model from the page. The `mask-image` fade at the bottom of the hero avatar and the hero gradient glow are checked against the light background. `avatar.png` is re-captured only if screenshots show a problem (AGENTS.md procedure).
7. **Light palette**: same hue family (285–295 oklch), near-white canvas with a faint indigo tint, darker lavender `--brand` and `--grad-2` so gradient text and links meet AA on white; `--primary` inverts to near-black.

## Risks / Trade-offs

- [Gradient text (`text-gradient`) starts at near-white `--grad-1`, invisible on a light canvas] → give `--grad-1/2/3` light-theme values with enough contrast; verify visually.
- [Hard-coded values missed] → grep for `white/`, `black/`, `oklch(1 0 0`, `#` in `src` after tokenising; screenshot every route in both themes.
- [Inline script drifts from the hook's logic] → keep both tiny, share the storage key/values via a comment, and cover the hook with a Vitest test; test the script's resolution logic by extracting it to a function string-tested or duplicated minimally.
- [Transition flicker when toggling (background and text animating separately)] → no global CSS transitions on colour; accept an instant switch.
- [Avatar halo on light bg due to the bottom mask] → check in screenshots; adjust mask or tile edge if needed.

## Open Questions

- Should the UI also offer a "System" option to clear a saved choice? Default: no, toggle only (can be added later without changing the specs).
