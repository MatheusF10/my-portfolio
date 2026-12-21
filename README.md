# Portfolio

Vite + React + TypeScript + Tailwind v4, content as typed MDX in Git, a procedural 3D avatar (Three.js / react-three-fiber), file-based routing via [ts-file-router](https://www.npmjs.com/package/ts-file-router), and spec-driven development with OpenSpec.

## Commands
| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server (regenerates `src/pages/routes.ts`) |
| `npm run build` | Validate content, generate routes, typecheck, build |
| `npm test` / `npm run lint` / `npm run typecheck` | Checks |
| `npm run new -- articles my-slug` | Scaffold a draft MDX file (`projects`, `articles`, `courses`, `skills`) |
| `npm run validate:content` | Validate all frontmatter against the Zod schemas |

## Updating content
Edit or add files under `content/` and commit. Schemas live in `src/content/schemas.ts`; invalid frontmatter fails `npm run build`.
`draft: true` hides an entry from lists and routes in production builds.

- `content/profile.mdx` – name, headline, links, bio and the `avatar` traits (skinTone, hairStyle, hairColor, glasses, beard, outfitColor)
- `content/{projects,skills,courses,articles}/*.mdx`

## Routing
Pages are `src/pages/**/page.tsx` (+ `layout.tsx`); `$slug` folders are dynamic segments. `src/pages/routes.ts` is generated and git-ignored.

## Specs
`openspec/` holds the change proposals (`npx openspec list`). Validate with `npm run validate:specs`.

## Deploy
GitHub Pages via `.github/workflows/deploy.yml`. Set your username in `.github/CODEOWNERS` and enable branch protection.
