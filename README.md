# Tebha

**Tebha** — natural cotton-linen womenswear, thoughtfully made in India **since 2023**.
A production-grade, mobile-first B2C fashion storefront with a hidden admin CRM.

Developed by **Runiverse-Technologies**.

---

## Table of contents

- [Overview](#overview)
- [Tech stack](#tech-stack)
- [Features](#features)
- [Prerequisites](#prerequisites)
- [Environment variables](#environment-variables)
- [Setup](#setup)
  - [1. Appwrite](#1-appwrite)
  - [2. Resend (email OTP)](#2-resend-email-otp)
  - [3. Razorpay](#3-razorpay)
  - [4. Install & configure](#4-install--configure)
  - [5. Provision the database](#5-provision-the-database)
- [Local development](#local-development)
- [Production build](#production-build)
- [Deploying to Vercel](#deploying-to-vercel)
- [Admin CRM](#admin-crm)
- [Graceful degradation / dev-mock mode](#graceful-degradation--dev-mock-mode)
- [Further documentation](#further-documentation)

---

## Overview

Tebha is a Next.js 16 (App Router) storefront built for a **broad audience of
women aged 14–50, including many elders**. The UX is deliberately elder-first:
large type, large tap targets (min 48px), high contrast, minimal steps, clear
labels, and full accessibility (aria labels, keyboard support, visible focus).

Customers browse the catalog, search, add to cart, log in with **email + OTP**,
and pay with **Razorpay** (prepaid only — no COD). A hidden `/admin` CRM lets
staff manage products, orders, customers, reviews, banners and CMS pages.

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router, React 19, Route Handlers) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4 + shadcn/ui (Radix primitives) |
| State | Zustand (cart), React Context (session / auth modal) |
| Backend / data | Appwrite Cloud — Database, Storage, Auth (custom token) |
| Email | Resend — login OTP |
| Payments | Razorpay (Orders + signature verification) |
| Validation | Zod |
| Charts | Recharts (admin dashboard) |
| Icons | lucide-react |

Server logic lives entirely in **Next.js Route Handlers** (`app/api/**`). There
is no separate backend service — Appwrite provides the database, file storage,
and the customer identity/session layer.

## Features

**Storefront**

- Home with hero banners, category strip, trending / best-seller / featured rails
- Shop with faceted filters (category, colour, size, price, rating, stock) and sort
- Instant search
- Product detail with gallery, variant selector, price, ratings, related products
- Cart (persisted, hydration-safe) and prepaid Razorpay checkout
- Customer accounts via email OTP; order history with a status tracker
- Verified-buyer reviews
- CMS-driven info pages (about, contact, privacy, terms, refund, shipping)
- SEO metadata + product JSON-LD

**Admin CRM (hidden `/admin`)**

- Email + password login (signed cookie session)
- Dashboard with sales charts
- Products CRUD (with image upload to Appwrite Storage)
- Orders list + status management
- Customers, reviews moderation, banners, CMS pages

## Prerequisites

- **Node.js 20+** and npm
- An **Appwrite Cloud** account (or a self-hosted Appwrite instance)
- A **Resend** account (for sending OTP emails) — optional in dev
- A **Razorpay** account (test mode is fine) — optional in dev

## Environment variables

Copy `.env.example` to `.env.local` (read by Next.js) and to `.env` (read by the
`tsx` setup/seed scripts via `dotenv/config`), then fill in real values.

Variables prefixed with `NEXT_PUBLIC_` are exposed to the browser bundle.
**Everything else is server-only — never expose it to the client.**

| Variable | Scope | Required | What it is / where to get it |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_APPWRITE_ENDPOINT` | client | yes | Appwrite API endpoint. Cloud default: `https://cloud.appwrite.io/v1`. Self-hosted: your instance URL. |
| `NEXT_PUBLIC_APPWRITE_PROJECT_ID` | client | yes | Project id — Appwrite Console → your project → **Settings**. |
| `NEXT_PUBLIC_APPWRITE_DATABASE_ID` | client | yes | Database id used by the app (default `tebha`). `npm run setup` creates it if missing. |
| `APPWRITE_API_KEY` | server | yes | Privileged API key with **databases + storage + users** scopes. Used by Route Handlers and the setup/seed scripts. Never ship to the client. |
| `RESEND_API_KEY` | server | no* | Resend API key — sends the login OTP. Omit to use dev-mock OTP. |
| `EMAIL_FROM` | server | no* | Sender identity `Name <email>` (default `Tebha <onboarding@resend.dev>`). |
| `AUTH_OTP_SECRET` | server | yes | Long random string used to sign/verify the OTP cookie. |
| `RAZORPAY_KEY_ID` | server | no* | Razorpay key id (used server-side to create orders). |
| `RAZORPAY_KEY_SECRET` | server | no* | Razorpay key secret (used to create orders and verify signatures). |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | client | no* | Public copy of the Razorpay key id — safe to expose to the browser checkout. Must match `RAZORPAY_KEY_ID`. |
| `ADMIN_SESSION_SECRET` | server | yes | Long random string used to sign the admin session cookie. |
| `NEXT_PUBLIC_SITE_URL` | client | yes | Canonical site URL — absolute links, SEO metadata, emails. |

*`no*` = optional for local dev (feature runs in mock/disabled mode) but
**required in production** for that feature to work. See
[Graceful degradation](#graceful-degradation--dev-mock-mode).

Generate secrets with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

See [`docs/env-reference.md`](docs/env-reference.md) for the full reference.

## Setup

### 1. Appwrite

1. Create a project at <https://cloud.appwrite.io> (or on your self-hosted
   instance).
2. Copy the **Project ID** into `NEXT_PUBLIC_APPWRITE_PROJECT_ID`.
3. Create an **API key** (Console → **Integrations / API keys**) with these
   scopes and copy it into `APPWRITE_API_KEY`:

   | Scope group | Needed scopes |
   | --- | --- |
   | Databases | `databases.read`, `databases.write`, `collections.read`, `collections.write`, `attributes.read`, `attributes.write`, `indexes.read`, `indexes.write`, `documents.read`, `documents.write` |
   | Storage | `buckets.read`, `buckets.write`, `files.read`, `files.write` |
   | Auth | `users.read`, `users.write` |

4. Leave `NEXT_PUBLIC_APPWRITE_DATABASE_ID` as `tebha` (or choose your own).

The schema is code — you do **not** create collections by hand. See step 5.

### 2. Resend (email OTP)

1. Create an account at <https://resend.com>.
2. Create an **API key** at <https://resend.com/api-keys> and put it in
   `RESEND_API_KEY`.
3. Set `EMAIL_FROM` as `Name <email>`. The default `Tebha <onboarding@resend.dev>`
   works with no domain setup, but in **test mode Resend only delivers to your
   own account email**. To send to any address, **verify a domain** under
   **Domains** and use a sender on it, e.g. `Tebha <no-reply@tebha.in>`.

If you skip Resend, login still works locally using the dev-mock OTP `000000`.

### 3. Razorpay

1. Create an account at <https://razorpay.com> and switch to **Test mode**.
2. Under **Settings → API Keys**, generate keys. Put the key id in both
   `RAZORPAY_KEY_ID` and `NEXT_PUBLIC_RAZORPAY_KEY_ID`, and the secret in
   `RAZORPAY_KEY_SECRET`.
3. Use Razorpay test cards to complete test payments.

If you skip Razorpay, the storefront works but checkout returns a friendly
"payments not configured" message.

### 4. Install & configure

```bash
npm install
cp .env.example .env.local   # fill in values
cp .env.example .env         # same values, for the setup/seed scripts
```

### 5. Provision the database

Run the idempotent schema-as-code setup, then seed demo data:

```bash
npm run setup   # creates the database, all collections, indexes, buckets
npm run seed    # loads demo categories, products, banners, CMS, admin user
```

`npm run setup` is safe to re-run — existing resources are treated as
"already exists" and skipped. See [`docs/appwrite-schema.md`](docs/appwrite-schema.md).

## Local development

```bash
npm run dev
```

Open <http://localhost:3000>. The storefront is at `/`; the hidden admin CRM is
at `/admin`.

## Production build

```bash
npm run build
npm start
```

## Deploying to Vercel

1. Push the repo to GitHub/GitLab and **Import** it into Vercel.
2. Framework preset: **Next.js** (auto-detected). Build command `next build`,
   output handled automatically — no overrides needed.
3. Add **all** environment variables from the table above in
   **Project → Settings → Environment Variables**. Remember the
   `NEXT_PUBLIC_*` ones must be present at build time.
4. Set `NEXT_PUBLIC_SITE_URL` to your production domain.
5. Run `npm run setup` and `npm run seed` **once** against your production
   Appwrite project (locally, with production values in `.env`). Vercel does not
   run these scripts.
6. Deploy. Verify `/` loads and `/admin` login works.

> Do **not** run `setup`/`seed` from the Vercel build — they are one-off
> provisioning scripts, not part of the build.

## Admin CRM

- URL: **`/admin`** (intentionally **hidden** — not linked from the storefront,
  and excluded from search-engine indexing).
- Login is **email + password** (not OTP).
- **Dev credentials:** `admin@tebha.in` / `admin123`.
- In production, admins live in the `admin_users` collection (seeded by
  `npm run seed`); change the password there. See
  [`docs/admin-guide.md`](docs/admin-guide.md).

## Graceful degradation / dev-mock mode

Every external integration is optional at boot. Feature code checks
`*Enabled` flags (see `lib/env.ts`) so the app runs even with missing keys:

| Missing keys | Behaviour |
| --- | --- |
| **Resend** | OTP runs in **mock mode** — the fixed code **`000000`** is accepted and no email is sent. |
| **Appwrite** | Catalog/CMS reads fall back to bundled **fixtures**; login and checkout are disabled with a clear message. The dev admin (`admin@tebha.in` / `admin123`) still works. |
| **Razorpay** | Checkout is disabled and returns a friendly "payments not configured" message (HTTP 503). |

This lets a developer clone the repo and see a working storefront before wiring
up any third-party account.

## Further documentation

| Doc | Contents |
| --- | --- |
| [`docs/architecture.md`](docs/architecture.md) | System overview, data-flow diagram, folder structure, rendering strategy |
| [`docs/auth-flow.md`](docs/auth-flow.md) | Email-OTP → Appwrite custom-token bridge; admin auth |
| [`docs/payment-flow.md`](docs/payment-flow.md) | Razorpay create-order → verify → confirm → decrement stock |
| [`docs/env-reference.md`](docs/env-reference.md) | Full environment-variable table |
| [`docs/admin-guide.md`](docs/admin-guide.md) | Non-technical guide to the CRM |
| [`docs/appwrite-schema.md`](docs/appwrite-schema.md) | Collections, attributes, indexes, permissions |

---

© Tebha · Developed by Runiverse-Technologies
