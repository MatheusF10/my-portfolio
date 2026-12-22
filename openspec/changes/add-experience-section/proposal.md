## Why
Long consultancy work (e.g. a multi-year insurance platform for a large Portuguese bank, delivered through ITSector) is not a personal project and does not fit the project cards. Presenting it as one would overstate ownership and risk disclosing client information. Visitors also see a gap between the 2020–2021 personal projects and the current role.

## What Changes
- New `experience` content collection (`content/experience/*.mdx`) validated by a Zod schema
- New "Experience" timeline section on the home page, newest first, hidden when there are no visible entries
- Seed entries for ITSector (consultancy) and Celfocus (current), both `draft: true` with clearly marked TODO placeholders, so nothing unverified is published
- Confidential entries can omit the client name and show a generic description
- Projects stay as personal projects only
- Corrected `date` of My Finance and OutBox to 2021 (already applied)

## Capabilities
### New Capabilities
- `experience-section`: professional experience collection and its timeline on the home page

### Modified Capabilities
None.

## Impact
`content/experience/`, `src/content/schemas.ts`, `src/content/index.ts`, `scripts/validate-content.mjs`, `scripts/new-content.mjs`, `src/components/sections/`, `src/pages/page.tsx`, navbar anchor (if any). No new dependencies.

## Out of scope
Naming the bank client, inventing roles or dates, a dedicated `/experience` page, CV export.
