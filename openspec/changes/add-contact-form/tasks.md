# Tasks

## 1. Validation schema and submit logic

- [x] 1.1 Create `src/features/contact/schema.ts` with the Zod schema (name, email, message) and add unit tests for empty, malformed email, too-short and too-long message; verify `npm test` passes
- [x] 1.2 Create `src/features/contact/submit.ts` that POSTs JSON to the Web3Forms endpoint, drops submissions whose honeypot is filled (returns success without calling `fetch`), and maps failures to an error; add Vitest tests with a mocked `fetch` covering success, rejection, network error and honeypot; verify `npm test` passes

## 2. Form UI

- [x] 2.1 Create `src/features/contact/ContactForm.tsx` with labelled name, email and message fields, off-screen honeypot (`tabIndex={-1}`, `aria-hidden`, `autoComplete="off"`), per-field errors and the idle/sending/success/error states; verify in the browser (dev server) that each state renders in light and dark mode
- [x] 2.2 Add the privacy notice next to the submit button; verify it is visible without interaction
- [x] 2.3 Keep typed values on error and clear them on success; verify manually with a forced failing request and with a successful one

## 3. Wire into the page and remove the address

- [x] 3.1 Update `ContactSection.tsx` to render the form plus the social links, and only the links when `VITE_WEB3FORMS_KEY` is undefined; verify by running the dev server with and without the variable
- [x] 3.2 Remove the Email row from `About.tsx` and the unused `Mail` import; verify `npm run typecheck` and `npm run lint` pass
- [x] 3.3 Remove `email` from `src/content/schemas.ts` and `content/profile.mdx`; verify `npm run validate:content` passes and `npm run build` output (`dist/`) contains no `mailto:` and not the former address (grep)
- [x] 3.4 Inspect `content/projects/dut-construtora.mdx` and `README.md` for the owner's address; remove it only if it is there

## 4. Configuration and docs

- [x] 4.1 Add `.env.example` with `VITE_WEB3FORMS_KEY=` (no value) and confirm `.env.local` is gitignored; verify with `git check-ignore .env.local`
- [x] 4.2 Pass `VITE_WEB3FORMS_KEY: ${{ vars.WEB3FORMS_KEY }}` to the build step in `.github/workflows/deploy.yml` (keep the hand-written checkout untouched) and in the CI build step if it builds; verify the YAML is valid
- [x] 4.3 Document the variable and the form in `README.md` (Portuguese) and add a short note to `AGENTS.md` if a rule is needed; verify by reading both

## 5. Integration check

- [x] 5.1 Run the CI sequence: `npm run validate:content`, `npm run validate:specs`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`; all pass
- [ ] 5.2 With a real key in `.env.local`, send one test message and confirm it arrives; the owner does this step since it needs their key and inbox

## Workflow follow-up

- Owner: create the Web3Forms key and add the repository variable `WEB3FORMS_KEY` before merging
- Archive the change with `openspec-archive-change` after merge
