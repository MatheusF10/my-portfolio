## Why
Publishing by merging content to Git requires automated checks and deployment.

## What Changes
- CI: typecheck, lint, test, build
- Static deploy to GitHub Pages with SPA fallback
- CODEOWNERS for mandatory human review

## Capabilities
### New Capabilities
- `deployment`: CI checks and static hosting

## Impact
`.github/`, `vite.config.ts` base path.
