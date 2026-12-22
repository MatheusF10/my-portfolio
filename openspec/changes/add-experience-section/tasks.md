## 1. Content model
- [ ] 1.1 Add `experienceSchema` and type to `src/content/schemas.ts`; register in `schemas`
- [ ] 1.2 Load the collection in `src/content/index.ts`; sort by `start` in `buildCollection`
- [ ] 1.3 Add a Vitest case for the schema and ordering in `src/content/collection.test.ts`
- [ ] 1.4 Support `experience` in `scripts/new-content.mjs`; `validate-content.mjs` picks it up via `schemas`

## 2. UI
- [ ] 2.1 `ExperienceSection` timeline using theme tokens, with "Present" and the confidential marker
- [ ] 2.2 Add it to `src/pages/page.tsx` (after About) and the navbar anchor if sections are linked there

## 3. Content
- [ ] 3.1 Seed `content/experience/itsector.mdx` and `celfocus.mdx` as `draft: true` with TODO placeholders (generic client description)
- [ ] 3.2 Owner fills in real roles/dates, then removes `draft`

## 4. Verify
- [ ] 4.1 `npm run validate:content`, `validate:specs`, `typecheck`, `lint`, `test`, `build`
- [ ] 4.2 Check the section in light and dark mode, desktop and mobile
