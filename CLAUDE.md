# TargetTrace: notes for Claude Code (read first)

No secrets are in this file. Real keys live only in `.env` (git-ignored) and in the Vercel project settings.

## What this is
A marketplace connecting customers with verified construction workers in California (plumbers, electricians, engineers, masons, and so on). The client moved it from Nigeria to California on 11 October 2026: towns are California cities plus an "Other (type your own)" option (typed towns are stored as `Location.custom = true` and kept out of pick lists), money is US dollars (whole dollars), times are Pacific (`src/lib/format.ts`), phones are US numbers (`src/lib/phone.ts`), the legal pages mention California (a California lawyer should review them), and document types are California licences (`src/lib/qualification-types.ts`), with a 24/7 chat assistant and a staff back office. Owner of the project: a software-engineering student who is **not a daily terminal user**: explain plainly, give click-by-click steps, and avoid jargon.

## Where things are
- Live site: https://targettrace.vercel.app (Vercel project `unkwnthebrand/targettrace`, free Hobby plan; production deploys are done from this folder with `npx vercel deploy --prod`; GitHub is NOT connected to Vercel, so pushing does not deploy)
- Database: Neon Postgres (Frankfurt). **One database is shared by local development and the live site** until a separate dev database is made. Local scripts and tests can touch live data.
- Code: GitHub `unkwnthebrand/targettrace` (private). Branch `main` is what is deployed: the glass look (frosted translucent panels over a gold and teal backdrop, IBM Plex, lucide line icons, quiet GSAP scroll reveals in `src/components/Motion.tsx`). The branch `redesign` holds the flat version that was live before the glass look; `go-live` and the tag `before-redesign` hold the original look. To revert a design, deploy that branch. Owner rules for the look: no purple gradients, pill buttons, fake reviews or metrics, emoji icons, em dashes, cursor effects or fake counters. Before a real launch the owner wants: custom domain, favicon (done), no "Made with AI" tag (none present), a privacy page and a terms page (built at /privacy and /terms, linked in the footer and the sign-up form; wording should be reviewed by a lawyer).
- Admin reports: `/admin` opens with a passkey alone (no account sign-in): env var `ADMIN_PASSKEY` (12+ chars, set in Vercel Production and local `.env`). It unlocks `/admin/reports` (registrations, income, manual payment records in the `Payment` table) and also the staff pages (`/staff/*`, worker review, chats, documents): `getStaff()` in `src/lib/auth/staff.ts` treats a valid passkey cookie as the oldest ADMIN account, so approvals are recorded against that user. The cookie lasts 30 days (owner's choice; the passkey therefore grants access to worker ID documents, so keep it private and rotate `ADMIN_PASSKEY` in Vercel if it leaks). Wrong guesses are throttled per IP. Paystack payments should later write rows into `Payment`.
- Customer and worker messaging (added 11 October 2026): customers have simple accounts (`/api/register-customer`, role `CUSTOMER`) and message verified workers from `/find` or the chat cards (`/messages/new?worker=ID`). Tables `DirectThread` and `DirectMessage` (one thread per customer and worker pair); inbox `/messages`, conversation `/messages/[id]` (polls every 5s via `/api/messages/[id]`), staff read-only view and close/reopen at `/staff/messages`. Rules: only customers start threads and only toward VERIFIED workers; sends are rate limited; the notification email never contains the message text and goes only to confirmed addresses (one email per burst); closed threads accept no messages; the pages and privacy page tell users staff can read messages. Logic is in `src/lib/messages.ts`. The header (`HeaderAccount`) now shows Sign in or Messages/Account.
- Email: Brevo SMTP (free, 300/day), sender is a Gmail address so mail may land in spam. Gmail app passwords were tried and refused by Google.
- Chat AI: built-in assistant (free) plus optional free Groq AI (`GROQ_API_KEY`, model `openai/gpt-oss-120b`). AI is only asked when the built-in assistant is confused (`AI_USE=unclear`). Groq renames models often: `npm run groq-models`.
- Staff/admin login on the live site: `targettracenet@gmail.com` (reset the password through "Forgot your password?"). Create more staff with `npm run make-admin -- email "Name" [OPERATOR]`.

## Stack
Next.js (App Router, Cache Components), React, TypeScript, Tailwind, Prisma 6 + PostgreSQL. Brand colour is gold from the logo; dark/light theme switches automatically by the visitor's local time (light 08:00 to 16:59). Site name is spelled **TargetTrace** (capital T twice).

## How the app is organised
- `src/lib/chat/`: `rules.ts` (built-in assistant), `groq.ts` (AI only works out intent; our code writes answers), `claude.ts` (optional Claude), `ai.ts` (chooses, with fallback), `actions.ts` (worker lookup, job logging).
- `src/lib/auth/`: scrypt passwords, signed cookie sessions, throttling, staff checks. Every staff page calls `assertStaff()` itself (a layout is not a security boundary).
- Documents are stored in the database (`QualificationFile`), never on disk, never public.
- Plans and prices: `src/lib/plans.ts` (prices are `null` = "coming soon").
- Migrations: `prisma/migrations` (one Postgres init migration). The Vercel build runs `prisma migrate deploy`.

## Rules that matter (learned the hard way)
- **Never run the test suites or scripts with real email on.** Start dev with `MAIL_MODE=outbox` (and `CHAT_PROVIDER=builtin`), or fake test addresses get real emails through Brevo. Setting an env var to an empty string in PowerShell DELETES it, so it does not switch things off.
- Test data uses `@example.test` addresses. Clean up after tests; the DB should hold no test accounts.
- Next.js here has breaking changes: read `node_modules/next/dist/docs/` before writing Next code. Reading `cookies()` needs `<Suspense>`; `instant = false` is set on staff pages.
- Never commit `.env`, `.vercel`, keys, or the admin password. Before every push, count occurrences of each real secret in the commits.
- The dev server sometimes serves stale code or CSS after edits: stop node, delete `.next`, restart.
- Stop the dev server before `prisma generate` (the engine file is locked while it runs).
- In this tool's PowerShell: `git push` fails with the Windows credential manager. Use `git -c credential.helper= -c "credential.helper=!gh auth git-credential" push`. Put commit messages in a file and use `git commit -F`. The tool blocks `Remove-Item` when it sits in the same command as certain text patterns, so delete files in their own command with `-LiteralPath`. Refresh PATH at the start of a command that uses `git` or `gh`: `$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")`.
- Headless browser tests leave temp profile folders in `%TEMP%` (`edge-XXXXXX`). Delete them; they once filled the disk.
- Ask before anything outward-facing (pushing, publishing, deleting, sending real email). The owner says "push it" to approve a push, and expects a check for secrets first.

## Still to do (owner will say when)
1. Card payments (Stripe is the usual choice for California/US; Paystack was the earlier Nigerian plan). Plans have no prices yet.
2. Decide for Professional/Business plans: free period vs "coming soon". Currently they register free.
3. Custom domain (then update `APP_URL`, `MAIL_FROM`, and make emails stop landing in spam).
4. Separate development database (Neon branch).
5. Upgrade from Vercel's free plan (non-commercial only) before real customers.
6. Optionally: demo workers for the owner demo (currently the live site is empty on purpose).
