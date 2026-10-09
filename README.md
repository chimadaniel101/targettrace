# TargetTrace

A marketplace that connects customers with verified construction workers (plumbers, electricians, engineers, masons and more) in Nigeria. A 24/7 chat assistant takes the customer's request and matches them with available workers; a human operator can take over the same conversation.

## What's built

- Homepage, services, how-it-works and worker-plans pages, with light/dark theme (automatic by the visitor's local time: light 8:00-16:59, dark otherwise; manual switch holds until the next change)
- Customer picker: trade, then the kind of job, then city
- Worker registration and sign-in, with three plans (Free, Professional for single-person businesses, Business for companies), qualification uploads, and a worker account page with verification status
- Chat assistant: finds verified workers by trade and city, prefers single professionals or companies as asked, logs a job request, and flags a conversation for a human. The built-in version is free and needs no key: it tolerates typos and everyday Nigerian phrasing and area names (e.g. "Ikeja" means Lagos), answers common questions (cost, payment, verification, how it works, cities and trades, timing, password help) with fixed honest answers, and brings in staff on request or complaint. Two optional AI upgrades: set `GROQ_API_KEY` (free, no card, key from console.groq.com/keys; default model `openai/gpt-oss-120b`, see `npm run groq-models`) or `ANTHROPIC_API_KEY` to use Claude. With both set, Claude is used; `CHAT_PROVIDER` can force `builtin`, `groq` or `claude`, and `AI_USE` chooses when the AI is asked (`unclear` = only when the built-in assistant does not understand, the default for Groq so the small free allowance lasts; `always` = every message). With Groq the AI only works out what the customer means (trade, city, one person or a company, a person wanted); our own code writes the answer from the database, so it cannot invent workers, prices or promises. Phone numbers are hidden from the AI, and any AI failure or used-up free allowance falls back to the built-in assistant. Limits: 40 messages per visitor per 10 minutes, and a chat over 120 messages goes to staff. `npm run test-chat` tries it from the terminal.
- Staff area at `/staff` (hidden from everyone who isn't admin or operator): review worker documents and approve or send back with a note, suspend accounts (admin only), a live chat inbox where staff take over a customer's conversation (and hand it back), and a list of customer job requests
- Security basics: scrypt password hashing, signed httpOnly session cookies, upload content checks, documents stored privately in the database (never public files), login and sign-up throttling, server-side staff checks on every page and action, same-site check on staff actions

- Forgot-password by email: one-time links (60 minutes, single use, only a hash stored), the same answer whether or not an email has an account, per-address and per-source limits, and a reset signs out every older login

- Email confirmation at sign-up: a one-time 24-hour link is emailed on registration (a button on the page confirms it, so email scanners can't use the link up), with a resend button on the account page; staff can't approve a worker until their email is confirmed, and staff made with `make-admin` count as confirmed

## Not built yet

- Payments and plan pricing (Paystack is planned)
- A custom domain (the live site uses a free `*.vercel.app` address)
- A separate development database (development and the live site currently share one)
- Limits such as sign-up and chat throttling are kept in each server's memory, so on Vercel they are per instance, not global

## Run it locally

Needs Node.js 20+ and a PostgreSQL database. Neon (neon.tech) has a free one.

```bash
npm install
cp .env.example .env          # then set DATABASE_URL, DIRECT_URL and SESSION_SECRET (see the file)
npx prisma migrate deploy     # creates the tables
npx tsx prisma/seed.ts        # adds the trades and cities
npm run dev                   # http://localhost:3000
```

While developing or running the automated tests, set `MAIL_MODE=outbox` so emails are saved to `storage/outbox/` and nothing real is sent.

## Deploying (Vercel + Neon)

The live site runs on Vercel with a Neon Postgres database.

1. Create the Neon project; put its pooled connection string in `DATABASE_URL` and the direct one in `DIRECT_URL`.
2. `npx vercel login`, then `npx vercel link --project targettrace`.
3. Add the settings from `.env.example` to the Vercel project (production): `DATABASE_URL`, `DIRECT_URL`, a new `SESSION_SECRET`, `APP_URL` (the public address), the `SMTP_*` and `MAIL_FROM` settings, and `GROQ_API_KEY` if you use the free AI. Do not add `MAIL_MODE`.
4. `npx vercel deploy --prod`. The build runs `prisma migrate deploy` (the `vercel-build` script) and then builds the site.
5. Create the first staff account against the live database with `npm run make-admin`.

To switch the chat assistant to Claude, set `ANTHROPIC_API_KEY` in `.env`.

Password-reset and confirmation emails: set `APP_URL` and either `SMTP_*` (Brevo is free and works well: host `smtp-relay.brevo.com`, port `587`, login and SMTP key from Brevo's SMTP page; a Gmail app password also works) or `RESEND_API_KEY` + `MAIL_FROM` in `.env` (see `.env.example`). Test with `npm run test-email -- you@example.com`. With neither set (or with `MAIL_MODE=outbox`), local development saves each email to `storage/outbox/` so you can open it and click the link.

Create your staff account (there is deliberately no public way to become staff):

```bash
npm run make-admin -- you@example.com "Your Name"            # admin; prints a one-time password
npm run make-admin -- helper@example.com "Their Name" OPERATOR
```

Then sign in at `/signin` and open `/staff`. Admins can do everything; operators can review workers and answer chats but can't suspend accounts.

## Stack

Next.js (App Router, Cache Components), React, TypeScript, Tailwind CSS, Prisma, PostgreSQL (Neon), hosted on Vercel.
