# Tebha

**Tebha** - natural cotton-linen womenswear, thoughtfully made in India **since 2023**.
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
  - [1. MongoDB Atlas (database)](#1-mongodb-atlas-database)
  - [2. Appwrite (image storage only)](#2-appwrite-image-storage-only)
  - [3. Resend (email OTP)](#3-resend-email-otp)
  - [4. Install & configure](#4-install--configure)
  - [5. Provision & seed](#5-provision--seed)
- [Local development](#local-development)
- [Production build](#production-build)
- [Deploying to Vercel](#deploying-to-vercel)
- [Admin CRM](#admin-crm)
- [Graceful degradation / dev-mock mode](#graceful-degradation--dev-mock-mode)
- [Further documentation](#further-documentation)

---

## Overview

Tebha is a Next.js 16 (App Router) storefront built for a **broad audience of
women aged 14-50, including many elders**. The UX is deliberately elder-first:
large type, large tap targets (min 48px), high contrast, minimal steps, clear
labels, and full accessibility (aria labels, keyboard support, visible focus).

Customers browse the catalog, search, add to cart, log in with **email + OTP**,
and check out (prepaid only - no COD). Payment is a **temporary dummy UPI/card
flow** - there is no payment gateway yet; the customer pays out-of-band to static
UPI/card details and the order is confirmed immediately (see
[`docs/payment-flow.md`](docs/payment-flow.md)). A hidden `/admin` CRM lets staff
manage products, orders, customers, reviews, banners and CMS pages.

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router, React 19, Route Handlers) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4 + shadcn/ui (Radix primitives) |
| State | Zustand (cart), React Context (session / auth modal) |
| Database | MongoDB (Mongoose ODM) - Atlas M0 free tier |
| Auth | Next.js JWT cookie sessions (access + refresh, via `jose`) |
| Storage | Appwrite Cloud - image storage only |
| Email | Resend - login OTP |
| Payments | Dummy UPI/card flow (no gateway - display-only details, immediate confirm) |
| Validation | Zod |
| Charts | Recharts (admin dashboard) |
| Icons | lucide-react |

**Next.js is the only backend.** Server logic lives entirely in **Next.js Route
Handlers** (`app/api/**`) and Server Components; **MongoDB** (via Mongoose) is the
database and **Next.js JWT cookies** are the auth layer. Appwrite is used **only
for image storage**. There is no separate backend service and the browser never
talks to a database directly.

## Features

**Storefront**

- Home with hero banners, category strip, trending / best-seller / featured rails
- Shop with faceted filters (category, colour, size, price, rating, stock) and sort
- Instant search
- Product detail with gallery, variant selector, price, ratings, related products
- Cart (persisted, hydration-safe) and prepaid checkout (dummy UPI/card flow - no gateway)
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
- A **MongoDB Atlas** account (free **M0** tier is enough) - or any MongoDB URI
- An **Appwrite Cloud** account (or a self-hosted instance) - **image storage only**
- A **Resend** account (for sending OTP emails) - optional in dev

## Environment variables

Copy `.env.example` to `.env` and fill in real values. A **single `.env`** is read
by **both** Next.js (dev/build/runtime) and the `tsx` setup/seed scripts (via
`dotenv/config`) - you only need this one file.

Variables prefixed with `NEXT_PUBLIC_` are exposed to the browser bundle.
**Everything else is server-only - never expose it to the client.**

| Variable | Scope | Required | What it is / where to get it |
| --- | --- | --- | --- |
| `MONGODB_URI` | server | yes | MongoDB Atlas SRV connection string (the app database). Unset ⇒ catalog/CMS use fixtures; auth/checkout/admin return 503. |
| `SESSION_SECRET` | server | yes | Long random string that signs the customer session JWTs (access + refresh cookies). |
| `NEXT_PUBLIC_APPWRITE_ENDPOINT` | client | yes | Appwrite API endpoint (storage only). Cloud default: `https://cloud.appwrite.io/v1`. Self-hosted: your instance URL. |
| `NEXT_PUBLIC_APPWRITE_PROJECT_ID` | client | yes | Project id - Appwrite Console → your project → **Settings**. Builds public image URLs. |
| `APPWRITE_API_KEY` | server | yes | Appwrite API key with **Storage** scopes only. Used by the image-upload route and `npm run setup` (auto-creates the buckets). Never ship to the client. |
| `RESEND_API_KEY` | server | no* | Resend API key - sends the login OTP. Omit to use dev-mock OTP. |
| `EMAIL_FROM` | server | no* | Sender identity `Name <email>` (default `Tebha <onboarding@resend.dev>`). |
| `AUTH_OTP_SECRET` | server | yes | Long random string used to sign/verify the OTP cookie. |
| `ADMIN_SESSION_SECRET` | server | yes | Long random string used to sign the admin session cookie. |
| `NEXT_PUBLIC_SITE_URL` | client | yes | Canonical site URL - absolute links, SEO metadata, emails. |
| `NEXT_PUBLIC_PAYMENT_UPI_ID` | client | no* | **Dummy payment** - UPI VPA shown on the checkout page. Display only; the server never reads it. |
| `NEXT_PUBLIC_PAYMENT_UPI_NAME` | client | no* | **Dummy payment** - payee name shown next to the UPI id. Display only. |
| `NEXT_PUBLIC_PAYMENT_CARD_NUMBER` | client | no* | **Dummy payment** - card number shown on the checkout page. Display only. |
| `NEXT_PUBLIC_PAYMENT_CARD_EXPIRY` | client | no* | **Dummy payment** - card expiry (MM/YY) shown on the checkout page. Display only. |
| `NEXT_PUBLIC_PAYMENT_CARD_CVV` | client | no* | **Dummy payment** - card CVV shown on the checkout page. Display only. |
| `NEXT_PUBLIC_PAYMENT_CARD_NAME` | client | no* | **Dummy payment** - cardholder name shown on the checkout page. Display only. |
| `RATE_LIMIT_WINDOW_MS` | server | no | Fixed window (ms) for the in-memory per-IP rate limiter in `middleware.ts` (default `60000`). |
| `RATE_LIMIT_MAX` | server | no | Max requests per window for non-`/api` routes, per IP (default `600`). |
| `RATE_LIMIT_API_MAX` | server | no | Max requests per window for `/api/*` routes other than auth/checkout, per IP (default `100`). |
| `RATE_LIMIT_AUTH_MAX` | server | no | Max requests per window for `/api/auth/*` and `/api/checkout/*`, per IP (default `20`). |

*`no*` = optional for local dev (feature runs in mock/disabled mode) but
**required in production** for that feature to work. See
[Graceful degradation](#graceful-degradation--dev-mock-mode).

Generate secrets with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

See [`docs/env-reference.md`](docs/env-reference.md) for the full reference.

## Setup

### 1. MongoDB Atlas (database)

1. Create a free account at <https://www.mongodb.com/atlas> and create a
   **free M0** cluster (any cloud/region).
2. Under **Database Access**, create a **database user** (username + password).
3. Under **Network Access**, add `0.0.0.0/0` (allow from anywhere). Vercel's
   egress IPs are dynamic, so an IP allowlist won't work in production.
4. Click **Connect → Drivers**, copy the **SRV connection string**, and put it in
   `MONGODB_URI`. Replace `<password>` with your DB user's password and add the
   database name in the path, e.g.:

   ```
   mongodb+srv://user:pass@cluster0.abcde.mongodb.net/tebha?retryWrites=true&w=majority
   ```

The schema is **code** (the per-entity `models/` directory, re-exported via the
`models/index.ts` barrel as `@/models`) - you do **not** create collections by
hand. Indexes are ensured by `npm run setup` (see step 5).

### 2. Appwrite (image storage only)

Appwrite is used **only for product/banner image storage** - not for the database
or auth.

1. Create a project at <https://cloud.appwrite.io> (or on your self-hosted
   instance).
2. Copy the **Project ID** into `NEXT_PUBLIC_APPWRITE_PROJECT_ID`.
3. Create an **API key** (Console → **Integrations / API keys**) with **Storage**
   scopes only and copy it into `APPWRITE_API_KEY`:

   | Scope group | Needed scopes |
   | --- | --- |
   | Storage | `buckets.read`, `buckets.write`, `files.read`, `files.write` |

The two buckets (`product-images`, `banner-images`) are **auto-created** by
`npm run setup` - you don't create them by hand.

### 3. Resend (email OTP)

1. Create an account at <https://resend.com>.
2. Create an **API key** at <https://resend.com/api-keys> and put it in
   `RESEND_API_KEY`.
3. Set `EMAIL_FROM` as `Name <email>`. The default `Tebha <onboarding@resend.dev>`
   works with no domain setup, but in **test mode Resend only delivers to your
   own account email**. To send to any address, **verify a domain** under
   **Domains** and use a sender on it, e.g. `Tebha <no-reply@tebha.in>`.

If you skip Resend, login still works locally using the dev-mock OTP `000000`
(as long as MongoDB is configured - the verify step upserts the user).

### 4. Install & configure

```bash
npm install
cp .env.example .env   # fill in values - one file, used by Next.js AND the scripts
```

### 5. Provision & seed

Run the idempotent setup, then seed demo data:

```bash
npm run setup   # ensures MongoDB indexes + creates the two Appwrite Storage buckets
npm run seed    # loads demo categories, products, banners, CMS, admin user into MongoDB
```

`npm run setup` is safe to re-run - existing resources are treated as
"already exists" and skipped. See [`docs/data-model.md`](docs/data-model.md).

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
   output handled automatically - no overrides needed.
3. Add **all** environment variables from the table above in
   **Project → Settings → Environment Variables**. Remember the
   `NEXT_PUBLIC_*` ones must be present at build time.
4. Set `NEXT_PUBLIC_SITE_URL` to your production domain.
5. Run `npm run setup` and `npm run seed` **once** against your production
   MongoDB cluster + Appwrite project (locally, with production values in `.env`).
   Vercel does not run these scripts.
6. Deploy. Verify `/` loads and `/admin` login works.

> Do **not** run `setup`/`seed` from the Vercel build - they are one-off
> provisioning scripts, not part of the build.

## Admin CRM

- URL: **`/admin`** (intentionally **hidden** - not linked from the storefront,
  and excluded from search-engine indexing).
- Login is **email + password** (not OTP).
- **Dev credentials:** `admin@tebha.in` / `admin123`.
- In production, admins live in the `admin_users` MongoDB collection (seeded by
  `npm run seed`); change the password there. See
  [`docs/admin-guide.md`](docs/admin-guide.md).

## Graceful degradation / dev-mock mode

Every external integration is optional at boot. Feature code checks
`*Enabled` flags (see `lib/env.ts`) so the app runs even with missing keys:

| Missing keys | Behaviour |
| --- | --- |
| **Resend** | OTP runs in **mock mode** - the fixed code **`000000`** is accepted and no email is sent. |
| **MongoDB** | Catalog/CMS reads fall back to bundled **fixtures**; login, checkout and admin data are disabled with a clear message (HTTP 503) - checkout is gated **only** by `mongoEnabled`. The dev admin (`admin@tebha.in` / `admin123`) still works. |
| **Appwrite** | Image **upload** returns a clear error; existing image URLs still render. |

This lets a developer clone the repo and see a working storefront before wiring
up any third-party account. The flags are `mongoEnabled`, `appwriteStorageEnabled`,
and `emailEnabled` (plus `useMockOtp`) - see `lib/env.ts`. There is **no**
`razorpayEnabled` flag; checkout is gated on `mongoEnabled` alone.

## Further documentation

| Doc | Contents |
| --- | --- |
| [`docs/architecture.md`](docs/architecture.md) | System overview, data-flow diagram, cached Mongo connection, edge session refresh, folder structure |
| [`docs/auth-flow.md`](docs/auth-flow.md) | Email-OTP → JWT-cookie session (access + refresh); middleware refresh; admin auth |
| [`docs/payment-flow.md`](docs/payment-flow.md) | Dummy UPI/card checkout - create pending order → immediate confirm → decrement stock (no gateway) |
| [`docs/env-reference.md`](docs/env-reference.md) | Full environment-variable + feature-flag table |
| [`docs/admin-guide.md`](docs/admin-guide.md) | Non-technical guide to the CRM |
| [`docs/data-model.md`](docs/data-model.md) | MongoDB/Mongoose collections, fields, indexes, DTO shape |

---

© Tebha · Developed by Runiverse-Technologies
