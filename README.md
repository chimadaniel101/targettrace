# BuildLink

A marketplace that connects customers with verified construction workers (plumbers, electricians, engineers, masons and more) in Nigeria. A 24/7 chat assistant takes the customer's request and matches them with available workers; a human operator can take over the same conversation.

## What's built

- Homepage, services, how-it-works and worker-plans pages, with light/dark theme (automatic by the visitor's local time: light 8:00-16:59, dark otherwise; manual switch holds until the next change)
- Customer picker: trade, then the kind of job, then city
- Worker registration and sign-in, with three plans (Free, Professional for single-person businesses, Business for companies), qualification uploads, and a worker account page with verification status
- Chat assistant: finds verified workers by trade and city, prefers single professionals or companies as asked, logs a job request, and flags a conversation for a human
- Security basics: scrypt password hashing, signed httpOnly session cookies, upload content checks, private file storage, login throttling

## Not built yet

- Staff area to verify workers and answer flagged chats
- Payments and plan pricing
- Password reset and email confirmation
- Cloud file storage (uploads are saved to `storage/` on the server)

## Run it locally

Needs Node.js 20+.

```bash
npm install
cp .env.example .env          # then set SESSION_SECRET (see the file)
npx prisma migrate dev        # creates the local SQLite database
npx tsx prisma/seed.ts        # adds the trades and cities
npm run dev                   # http://localhost:3000
```

To switch the chat assistant to Claude, set `ANTHROPIC_API_KEY` in `.env`.

## Stack

Next.js (App Router, Cache Components), React, TypeScript, Tailwind CSS, Prisma, SQLite for development.
