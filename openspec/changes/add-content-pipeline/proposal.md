## Why
Portfolio content must be updated by committing typed MDX files to Git, with invalid content failing the build.

## What Changes
- Add MDX collections: profile, skills, projects, courses, articles
- Validate frontmatter against schemas; fail build on errors
- Hide drafts; sort by date

## Capabilities
### New Capabilities
- `content-collections`: typed, validated MDX content authored in Git

## Impact
New `content/` folder, `src/content/`, Vite MDX plugin config.
