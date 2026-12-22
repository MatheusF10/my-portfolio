# AGENTS.md

Personal portfolio: Vite 8 + React 19 + TypeScript 7 + Tailwind v4, MDX content, procedural 3D avatar (Three.js / react-three-fiber). For the overview, folder structure and routes, see [README.md](README.md) (in Portuguese). This file only covers what cannot be inferred from the code.

## Commands

- `npm run dev`: regenerates `src/pages/routes.ts` and starts Vite.
- `npm run typecheck`, `npm run lint` (oxlint), `npm test` (Vitest).
- `npm run validate:content` and `npm run validate:specs`.
- `npm run build`: validates content, generates routes, runs `tsc -b` and `vite build`.
- `npm run new -- <projects|articles|courses|skills> <slug>`: creates a draft MDX file.

CI (`.github/workflows/ci.yml`) runs, in order: validate:content, validate:specs, typecheck, lint, test, build. Before calling a task done, run at least the checks relevant to your change.

## Project rules

- **`src/pages/routes.ts` is generated** (ts-file-router) and gitignored. Do not edit it; routes come from the structure of `src/pages/**/page.tsx`. If typecheck fails because the file is missing, run `npm run generate:routes`.
- **Content lives in `content/**/*.mdx`**, validated by Zod schemas in `src/content/schemas.ts`. Invalid frontmatter fails the build. `draft: true` hides an entry in production.
- **The avatar is configured by `content/profile.mdx`** (`skinTone`, `hairStyle`, `hairColor`, `glasses`, `beard`, `outfitColor`).
- **The repository uses SHA-256 Git objects.** That is why CI does the checkout by hand (`actions/checkout` only supports SHA-1). Do not replace that step with `actions/checkout`.
- All AI-generated code requires human review before merge (CODEOWNERS + branch protection).

## OpenSpec

Behaviour changes are proposed in `openspec/changes/` and validated with `npm run validate:specs` (`--strict`). The `openspec-*` skills live in `.claude/skills/` and `.agents/skills/`. For new features, start from a proposal (`openspec-propose`) instead of editing code directly.

## 3D avatar (`src/features/avatar/`)

Subfolders: `model/` (geometry, textures, `Avatar.tsx`), `behavior/` (`expressions.ts`, `avatarEvents.ts`), `view/` (canvas, companion, view, capability).

- The model is procedural, so it can only be judged from renders: **verify changes with screenshots**, not just typecheck.
- The site first paints the still `public/avatar.png` and fades the 3D model in later. `capability.ts` sends software renderers (SwiftShader) to the still image only.
- **Expressions:** the mouth rests closed. `mouth.ts` builds every part open with the closed shape as a morph target, and one value, `open` (0..1), drives the morphs, the skin cut and the beard fade together. `expressions.ts` is a pure scheduler (smile, one-eye wink, irregular blinks, greetings) with Vitest tests. The page talks to the canvas through `avatarEvents.ts`: clicks on links and buttons emit `smile`, and arrivals at a section emit `greet`.
- **Companion:** on the home page, `AvatarCompanion` holds the only `AvatarView` and docks it at an `AvatarAnchor` in each section. Mark each section's root with `data-avatar-section`. A section anchor opens (pushing the heading right) only while the avatar is there, and the avatar changes section after 800 ms without scrolling.
- After any change to the model or traits, **`public/avatar.png` must be re-captured** (there is no script for it yet): 640×640 viewport, `deviceScaleFactor` 1, hero camera (z 3.6, fov 35), transparent background (RGBA).
- How to verify: a throwaway Vite page outside the repo that imports `Avatar` with `animate={false}`, copies the lights from `AvatarCanvas`, and reads camera/traits from the query string. Pass `mouthOpen` (for example from `?open=0.5`) to check the mouth at any point between closed and open; the still is captured with `open=0`. Capture with headless Chrome (`--headless=new`) over the DevTools protocol.
  - To capture the real page (not the PNG), use `--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist`.
  - Set `cacheDir` explicitly in the throwaway Vite config, so it does not pollute `node_modules/.vite`.
  - Port 5199 is taken on the maintainer's machine; use another one.
  - Useful views: hero, narrow-fov close-up, orbit at ~40° yaw, and traits without beard / with dark skin. For the mouth, check `open` at 0, 0.15, 0.5 and 1.

## Parallel work

Several agent sessions may edit this repository at the same time, including the same avatar files (`Avatar.tsx`, `textures.ts`, `AvatarCanvas.tsx`, `AvatarView.tsx`).

- Re-read the relevant section right before each edit.
- Make small, targeted edits; never rewrite a whole shared file.
- Generated artefacts (such as `public/avatar.png`) can be overwritten by another session: check them at the end.

## Security

Do not put credentials, tokens, keys or unnecessary personal data in code, content or messages. Report suspected violations to information.security@celfocus.com.
