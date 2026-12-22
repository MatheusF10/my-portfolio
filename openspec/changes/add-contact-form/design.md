## Context

See proposal.md - Why. Today `profile.email` (frontmatter, validated by `z.email().optional()` in `src/content/schemas.ts`) feeds two `mailto:` links: `ContactSection.tsx` and the Details card in `About.tsx`. The site is a static Vite SPA deployed to GitHub Pages (`.github/workflows/deploy.yml`), so there is no backend of our own. UI primitives (`Button`, `Card`) and Zod already exist; there is no form or input component yet.

## Goals / Non-Goals

**Goals:**
- Visitors can send a message without the owner's address being in the bundle, the DOM or the repo.
- Basic bot protection with no third-party scripts.

**Non-Goals:**
- Captcha, rate limiting, message storage, or an own backend.
- Removing the address from git history.

## Decisions

**Web3Forms over our own endpoint.** A static host cannot receive POSTs. Web3Forms takes a JSON `fetch` POST to its public endpoint and forwards it to the address configured in its dashboard, so the address never reaches the client. Alternative: Formspree (equivalent; Web3Forms chosen by the owner).

**Access key via `VITE_WEB3FORMS_KEY`.** Web3Forms access keys are meant to be public (they only allow sending to the owner's inbox), but they are still a credential under the project's security policy, so the key stays out of git. Vite inlines `VITE_*` values at build time, so the deploy workflow passes it from a GitHub Actions repository variable. `.env.example` documents the name without a value, and `.env.local` stays gitignored. Alternative: committing the key (rejected by policy).

**Honeypot, silent success.** A text input named `botcheck`-style (e.g. `website`) is positioned off-screen with `tabIndex={-1}`, `aria-hidden` and `autoComplete="off"`; not `display:none`, which some bots skip. If it has a value, the submit handler returns the success state without calling the service, so bots get no signal to adapt. Alternative: Web3Forms' own `botcheck` checkbox handled server-side; rejected because dropping client-side saves a request and quota.

**Validation with Zod, no form library.** One schema in `src/features/contact/schema.ts` (name 1-80 chars, `z.email()`, message 10-2000 chars), reused by the component and unit tests. State is a small `useState` machine: `idle | sending | success | error`. Alternative: react-hook-form (a new dependency for three fields, rejected).

**Missing key degrades to links.** `import.meta.env.VITE_WEB3FORMS_KEY` undefined renders only the social links, so forks and local builds without the key show nothing broken.

**Remove `email` from the schema and `profile.mdx`.** Keeping it optional but unrendered would still bundle it (the MDX frontmatter is imported), which breaks the "not bundled" requirement. `content/projects/dut-construtora.mdx` also matched a case-insensitive `email` search; check it during implementation and only change it if it is the owner's address.

**Component layout.** `src/features/contact/ContactForm.tsx` holds the form; `ContactSection.tsx` keeps the card, heading and avatar anchor and renders the form plus the social links. Form labels are real `<label>`s, errors are linked with `aria-describedby`, and the status message uses `role="status"` / `role="alert"`. Fields use existing design tokens (`border-border`, `bg-muted/30`) and work in light and dark mode.

## Risks / Trade-offs

- [Honeypot is weak against targeted bots] → Accepted for now; add Turnstile later if spam arrives (out of scope).
- [Visitor data goes to a third party] → Privacy notice next to the button; the owner should check Web3Forms' terms for their needs.
- [Key is visible in the built JS] → By design for this service; it can only deliver to the owner's inbox, and can be rotated in the dashboard.
- [Free-tier quota exhausted or service down] → Error state keeps the message and points to the social links.
- [Address remains in git history and old deploys] → Out of scope; consider a fresh alias and tell the owner.

## Migration Plan

1. Owner creates a Web3Forms access key for the destination inbox and adds it as the repository variable `WEB3FORMS_KEY` (Settings → Variables) and, for local testing, in `.env.local`.
2. Merge; the deploy workflow passes the variable to the build.
3. Rollback: revert the commit; the previous `mailto:` links return only if the `email` field is restored.
