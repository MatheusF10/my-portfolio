## Context
Collections are built by `buildCollection` from MDX frontmatter and Zod schemas, sorted by `relevance` then `date`. Entries here sort by `start`. `ProjectsSection`/`LearningSection` already hide themselves when empty.

## Decisions
- **New collection, not a project flag**: experience has different fields (company, role, period) and semantics (employment, not authored work). Alternative: reuse `projects` with a flag; rejected as it blurs ownership.
- **Sorting**: `buildCollection` sorts on `date`; extend it to fall back to `start` so no collection-specific sorting is needed.
- **Placeholders via `draft: true`**: seeds contain `TODO` fields and stay hidden in production; the owner fills in real data and removes `draft`. Dev shows them.
- **Confidentiality in content, not code**: the `confidential` flag only drives a visible marker; the generic wording is authored in the MDX.
- **Home section only**, no `/experience` route (YAGNI).

## Risks
- Seed placeholders showing in dev could be mistaken for real data. Mitigated by `draft: true` and `TODO` text.
- Tailwind/theme work in `add-light-dark-mode` touches shared components; the new section must use theme tokens only.
