# Architecture

Tebha is a single Next.js 16 (App Router) application, and **Next.js is the only
backend**. Server logic runs inside Next.js **Route Handlers** (`app/api/**`)
and Server Components; the data store is **MongoDB** (accessed with Mongoose).
Appwrite provides **image Storage only**. Resend sends OTP emails. There is **no
payment gateway** - checkout uses a **temporary dummy UPI/card flow** (see
[`payment-flow.md`](payment-flow.md)).

## System overview

- **Storefront** (`app/(store)/**`) - mostly **Server Components** that read
  from `services/*` for SEO and fast first paint. Interactive islands (cart,
  filters, search, checkout, reviews) are Client Components under `features/**`.
- **Admin CRM** (`app/admin/**`) - a hidden area guarded by a signed cookie.
  All admin **writes** go through `app/api/admin/*` Route Handlers protected by
  `requireAdminApi()`.
- **Route Handlers** (`app/api/**`) - the only place that touches privileged
  secrets (Mongo URI, Resend key, session/OTP/admin signing secrets, Appwrite
  Storage key).
- **MongoDB** - the application database (catalog, orders, reviews, users,
  addresses, CMS, banners, admin users), read/written via **Mongoose** models.
- **Appwrite Storage** - product & banner images only. Images are stored as
  **URL strings** on the documents; the browser loads them directly.
- **Customer auth** - fully in Next.js: signed **JWT cookies** (access +
  refresh), no Appwrite Auth. See [`auth-flow.md`](auth-flow.md).

## Data-flow diagram

```
                         BROWSER (Next.js client components)
                                       │
                                       │  fetch() - same-origin, HttpOnly
                                       │  session cookie sent automatically
                                       ▼
                        ┌──────────────────────────────┐
                        │  Next.js (the only backend)   │
                        │  ├─ Server Components (RSC)    │
                        │  └─ Route Handlers app/api/**  │
                        │        (node runtime, secrets) │
                        └──────────────┬────────────────┘
                                       │
        ┌───────────────┬──────────────┼─────────────────────────────────┐
        ▼               ▼              ▼                                   ▼
┌───────────────┐ ┌───────────┐ ┌─────────────┐                  /api/auth/otp/*
│   MongoDB     │ │ Appwrite  │ │   Resend    │                  /api/auth/session
│  (Mongoose)   │ │  Storage  │ │  OTP email  │                  /api/checkout/*
│  app database │ │  images   │ │             │                  /api/reviews
└───────────────┘ └───────────┘ └─────────────┘                  /api/admin/*
```

No external payment gateway sits in this diagram - orders are confirmed by the
in-app dummy payment flow, entirely inside Next.js + MongoDB.

- **Every** request to privileged data goes through Next.js. The browser never
  talks to MongoDB or Appwrite's database - there is **no browser Appwrite SDK**
  anymore (`lib/appwrite/client.ts` is deleted).
- Server Components fetch catalog/CMS/order data through `services/*`, which use
  the Mongoose models and **fall back to fixtures** when `MONGODB_URI` is unset.
- The only browser ↔ Appwrite traffic is loading image URLs (plain `<img>`
  requests to the Storage view endpoint).

## Mongo connection (cached)

`lib/mongodb.ts` exposes `dbConnect()` and `mongoEnabled`. Every function that
touches the DB calls `await dbConnect()` first. On Vercel/serverless, module
state is reused across warm invocations, so the connection **promise is memoised
on `globalThis`** - without this, each request would open a new connection and
quickly exhaust Atlas M0's connection cap. `bufferCommands` is disabled and the
server-selection timeout is 10 s, so a misconfigured URI fails fast instead of
hanging.

## Edge middleware - silent session refresh

`middleware.ts` runs at the **edge** before every page/route (static assets are
skipped by its matcher). When the short-lived **access** cookie is missing or
expired but the **refresh** cookie is still valid, it re-mints the access cookie
in place - **no database round-trip**, because both tokens carry the identity
claims (`email`, `name`) and Mongoose cannot run on the edge. This keeps RSC
always seeing a valid session while access tokens stay short-lived (30 min).
Token primitives live in `lib/auth-tokens.ts` (edge-safe `jose`, no
`server-only`), and the Node-side wrappers in `lib/session.ts`.

The same middleware also applies **global per-IP rate limiting** via
`lib/rate-limit.ts` - an in-memory fixed-window limiter. Requests are bucketed by
client IP into tiers: `/api/auth/*` and `/api/checkout/*` share the strictest cap
(`RATE_LIMIT_AUTH_MAX`, default 20/min), other `/api/*` routes use
`RATE_LIMIT_API_MAX` (default 100/min), and everything else uses `RATE_LIMIT_MAX`
(default 600/min), all over a `RATE_LIMIT_WINDOW_MS` window (default 60 000 ms).
Over-limit requests receive **HTTP 429** with a `Retry-After` header. Because the
window state is in memory, counts are **per-instance** and reset on redeploy.

## Folder structure

```
app/
  (store)/            Storefront route group (Server Components + islands)
    page.tsx          Home
    shop/ product/ cart/ checkout/ orders/ profile/ categories/
    layout.tsx        Store shell (header, footer, providers)
  admin/              Hidden CRM
    login/            Email + password login
    (protected)/      Guarded CRM pages (dashboard, products, orders…)
  api/                Route Handlers (all server logic)
    auth/otp/request  Send OTP (Resend or mock)
    auth/session      Verify OTP -> upsert Mongo user -> set JWT cookies
    checkout/order    Create pending order + confirm it (dummy payment)
    reviews           Verified-buyer reviews
    admin/*           Admin CRUD (guarded)
  layout.tsx          Root layout + metadata
  globals.css         Tailwind v4 tokens & theme
middleware.ts         Edge silent session refresh + global per-IP rate limiting

components/
  ui/                 shadcn/ui primitives (Button, Input, Dialog, …)
  product/ layout/    ProductCard/Grid/Price/StarRating, Section, header, footer

features/             Client-side feature modules (hooks + interactive UI)
  auth/               useOtp, session-context, auth-modal-context
  cart/               Zustand cart store
  catalog/            hero, category strip, search, filters, product actions
  checkout/           address form, dummy UPI/card payment UI
  orders/ reviews/ admin/ account/

lib/
  mongodb.ts          Cached Mongoose connection + mongoEnabled
  session.ts          Customer JWT-cookie session helpers (Node)
  auth-tokens.ts      Edge-safe JWT sign/verify (jose)
  appwrite/server.ts  Appwrite Storage client (images only)
  admin/session.ts    Signed admin cookie helpers
  otp.ts email.ts     Integration helpers
  rate-limit.ts       In-memory fixed-window per-IP limiter (used by middleware)
  env.ts              Env loader + *Enabled flags (graceful degradation)
  constants.ts utils.ts validations.ts
  data/               Fixtures used when Mongo is unconfigured
  seo/                Product JSON-LD

models/               Per-entity Mongoose models + index.ts barrel (@/models);
                      _serialize.ts holds the toDTO/toDTOs serializers
services/             Server-only data access (catalog, cms, orders, admin-*)
types/                Shared TypeScript types
scripts/              setup (indexes + Storage buckets), seed (demo data)
```

## Rendering strategy

| Area | Strategy | Why |
| --- | --- | --- |
| Home, shop, product, categories, CMS pages | **Server Components** reading `services/*` | SEO, fast first paint, no client data waterfall |
| Cart, filters, instant search, variant selector, checkout, review form | **Client Components** (islands) | Need hooks / interactivity / browser APIs |
| Product & admin API | **Route Handlers**, `runtime = "nodejs"` | Access Node + Mongoose + privileged secrets |
| Admin list/mutation routes | `dynamic = "force-dynamic"` | Always reflect the latest data; cookie-gated |
| Session refresh | **Edge middleware** | Re-mint access cookie without a DB hit |
| Session / auth modal / cart | **React Context + Zustand** | Cross-tree client state; cart persists locally |

Client state that persists (the cart) is guarded against hydration mismatch -
counts render only after mount. Orders store `items` (array of objects) and
`address` (object) **natively** in MongoDB - no JSON-string encode/decode - and
services serialize each document through `toDTO` so the UI receives the familiar
`$id` / `$createdAt` / `$updatedAt` shape.
