# Freelance CRM

A lightweight command center for solo freelancers — track leads, pipeline stages, follow-ups, and invoices in one place.

**Value prop:** Stop losing leads and unpaid invoices in spreadsheets.

## Features

- **Lead inbox** — add a prospect in ~30 seconds
- **Kanban pipeline** — 9 stages from new lead to closed
- **Follow-up reminders** — dashboard surfaces cold leads and proposals
- **Invoice tracker** — pending, paid, and overdue status
- **Payment links** — Stripe / Razorpay links auto-created on invoice
- **Real email** — send invoices and reminders via Resend (mailto fallback)
- **Google Calendar** — sync follow-ups, deadlines, and invoice due dates
- **Overdue escalation** — auto-escalating reminders at 1, 7, and 14 days
- **Daily dashboard** — today's actions and overdue cash total

## Quick start

### 1. Start PostgreSQL

```bash
docker compose up -d
cp .env.example .env
```

Postgres runs on port **5433** (mapped from 5432 inside the container) to avoid conflicts with other local Postgres instances.

### 2. Run migrations and seed

```bash
npm run db:migrate   # or: npx prisma db push
npm run db:seed
```

### 3. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — the dashboard shows seeded sample data with actionable items.

## Integrations

Configure keys in `.env`, then visit **Integrations** in the sidebar.

| Integration | Env vars | What it does |
|-------------|----------|--------------|
| **Resend** | `RESEND_API_KEY`, `EMAIL_FROM` | Send invoices & reminders |
| **Stripe** | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Payment links (USD, etc.) |
| **Razorpay** | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Payment links (INR) |
| **Google Calendar** | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Sync follow-ups & due dates |
| **Cron** | `CRON_SECRET` | Protect overdue escalation endpoint |

### Webhooks

Register these URLs in your payment provider dashboards to auto-mark invoices paid:

- Stripe: `{APP_URL}/api/webhooks/stripe` — event: `checkout.session.completed`
- Razorpay: `{APP_URL}/api/webhooks/razorpay` — events: `payment_link.paid`, `payment.captured`

### Overdue escalation cron

Run daily to send escalating payment reminders:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" \
  http://localhost:3000/api/cron/escalate-overdue
```

Or use **Run escalation now** on the Integrations page.

## Optional password protection

Set `APP_PASSWORD` in `.env` to require a password on `/login`. Leave it unset for open local access during development.

## Tech stack

- Next.js (App Router) + TypeScript
- Prisma + PostgreSQL
- Tailwind CSS
- Resend, Stripe, Razorpay, Google Calendar API
- @hello-pangea/dnd for Kanban drag-and-drop

## Project structure

```
src/app/           # Pages (dashboard, pipeline, client detail, settings)
src/components/    # UI components
src/lib/           # DB, payments, email, calendar, escalation
prisma/            # Schema, migrations, seed
```
