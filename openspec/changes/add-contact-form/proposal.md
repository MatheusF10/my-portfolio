# Proposal

## Why

The owner's email address is published in plain text: `content/profile.mdx` feeds a `mailto:` link in both the About card and the Contact section, so the address sits in the JS bundle and the rendered DOM. Scrapers harvest it for spam and scams. A contact form removes the address from the site while still letting visitors write.

## What Changes

- Replace the email button in the Contact section with a contact form (name, email, message) submitted to Web3Forms with a `fetch` POST.
- Add a hidden honeypot field; submissions that fill it are dropped client-side and never sent.
- Validate the form with Zod (same library the content pipeline uses) and show per-field errors.
- Show explicit sending, success and error states; keep the typed message on error so nothing is lost.
- Add a short privacy note beside the submit button (data goes to Web3Forms, used only to reply).
- Remove the Email row from the About "Details" card.
- **BREAKING**: remove the `email` field from the `profile` schema and from `content/profile.mdx`, so the address is no longer bundled.
- Read the Web3Forms access key from `VITE_WEB3FORMS_KEY` (never committed); inject it at build time in the deploy workflow from a GitHub repository variable.
- When the key is missing, the form is replaced by the social links so the section never shows a broken form.
- Keep the LinkedIn and GitHub links as a fallback.

## Capabilities

### New Capabilities
- `contact-form`: how visitors contact the owner from the site: fields and validation, honeypot spam protection, submission states, privacy note, and the guarantee that no email address is rendered or bundled.

### Modified Capabilities

(none: existing specs cover page transitions only)

## Impact

- Code: `src/components/sections/ContactSection.tsx`, `src/components/sections/About.tsx`, a new contact-form component and Zod schema, `src/content/schemas.ts`, `content/profile.mdx`.
- Config: `.github/workflows/deploy.yml` (pass the key as a build env var), new `.env.example`, `.gitignore` check for `.env*.local`.
- Dependencies: none (native `fetch`, existing Zod and UI components).
- External: Web3Forms receives each visitor's name, email and message. The destination address is configured in the Web3Forms account, not in the repo.
- Out of scope: captcha/Turnstile (add later if the honeypot is not enough), rate limiting, and scrubbing the old address from git history (the address stays in past commits; consider using a fresh alias).
