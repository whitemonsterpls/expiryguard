# ExpiryGuard

Never lose a domain, SSL certificate, or subscription to a missed renewal date again.

ExpiryGuard tracks expiration dates for domains, SSL certificates, and recurring subscriptions, and sends automated reminders via email and Telegram before it's too late — with automatic expiry detection for domains via WHOIS.

**Live demo:** [expiryguard-gold.vercel.app](https://expiryguard-gold.vercel.app)

---

## Why this exists

A single expired domain can mean a client's website going down, a lost SSL handshake scaring off visitors, or a forgotten subscription silently charging a card. ExpiryGuard is a small, focused SaaS tool that solves exactly that problem — nothing more, nothing less.

## Features

- **Passwordless auth** — magic link sign-in via Supabase Auth
- **Automatic domain expiry detection** — WHOIS lookup with support for both international registries (`.com`, `.org`) and country-code registries with non-standard field names (`.ru`)
- **Multi-channel notifications** — email (Resend) and Telegram (Bot API), with configurable reminders at 30/14/7/1 days before expiry
- **Duplicate-safe daily cron job** — checks all tracked items and sends alerts without ever double-notifying
- **Billing** — one-time payment flow via RoboKassa (RU/CIS payment gateway) with signature-verified webhooks, manual renewal reminders, and automatic downgrade on expiry
- **Light/dark theme** — instant, flash-free toggle via CSS custom properties, no extra dependency
- **Free tier limit** — 3 tracked items on the free plan, enforced server-side

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router), deployed on Vercel |
| Database & Auth | Supabase (Postgres + Row Level Security) |
| Email | Resend |
| Messaging | Telegram Bot API |
| Payments | RoboKassa |
| Styling | Tailwind CSS, CSS custom properties for theming |
| Fonts | Fraunces, IBM Plex Sans, IBM Plex Mono |

No external animation, state-management, or UI component libraries — kept deliberately minimal to reduce long-term maintenance surface.

## Technical highlights

A few problems worth mentioning that came up while building this:

- **WHOIS response shape varies wildly by registry.** International registries return a single object with a field like `expiryDate`; Russian-zone registries return `paid-till`; some registries return an array of records from multiple referral servers. The lookup logic scans all records for any key matching a set of known patterns rather than hardcoding one field name.
- **Row Level Security + service role separation.** User-facing queries run under RLS policies scoped to `auth.uid()`. The daily cron job and payment webhook run with the Supabase service role key (bypassing RLS by design), since they act across all workspaces without a user session — kept strictly server-side, never exposed to the client.
- **Next.js Server Actions cache gotcha.** Mutations via Server Actions don't always propagate to already-mounted client components automatically; `router.refresh()` is used explicitly after writes to guarantee the UI reflects the latest server state.
- **Referential integrity.** `ON DELETE CASCADE` on the notification log's foreign key, so deleting a tracked item doesn't fail after it has an alert history.
- **Signed webhooks.** The RoboKassa payment webhook verifies an MD5 signature before trusting any payment confirmation, preventing forged payment notifications from granting access.
- **Build-time vs. request-time execution.** API routes that depend on runtime environment variables are marked `export const dynamic = 'force-dynamic'` and instantiate third-party clients (Resend, Supabase) lazily inside the handler — otherwise Next.js's static analysis at build time can execute the module before environment variables are available, causing the build to fail on Vercel.

## Known limitations

- Automated recurring billing is not implemented — RoboKassa's recurring-charge API requires manual approval from their support team (~3 business days) and business registration, so renewal is currently a one-time payment with an email reminder before expiry.
- Transactional email is sent from Resend's shared test domain, which only delivers to the account owner's own inbox — a verified custom domain is needed before real users can receive notifications.

## Project structure

```
app/
  api/            → route handlers (WHOIS lookup, cron jobs, payment webhook)
  dashboard/       → authenticated app (tracked items, settings, billing)
  login/           → magic link auth
  payment/         → RoboKassa redirect landing pages
lib/
  notifications/   → email + Telegram dispatch
  robokassa.js     → payment URL + webhook signature helpers
  supabase/        → browser + server Supabase clients
components/
  ThemeToggle.jsx
supabase/
  schema.sql       → database schema + RLS policies
```

## Running locally

```bash
npm install
cp .env.example .env.local   # fill in Supabase, Resend, Telegram, RoboKassa keys
npm run dev
```

Requires a Supabase project with the schema in `supabase/schema.sql` applied via the SQL editor.

---

Built as a solo project to learn full-stack development end to end — from schema design to a deployed, working product.