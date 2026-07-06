# Architecture

Tebha is a single Next.js 16 (App Router) application. It has **no separate
backend service** — server logic runs inside Next.js **Route Handlers**
(`app/api/**`), and Appwrite Cloud provides the database, file storage, and the
customer identity/session layer. Resend sends OTP emails; Razorpay processes
payments.

## System overview

- **Storefront** (`app/(store)/**`) — mostly **Server Components** that read
  from `services/*` for SEO and fast first paint. Interactive islands (cart,
  filters, search, checkout, reviews) are Client Components under `features/**`.
- **Admin CRM** (`app/admin/**`) — a hidden area guarded by a signed cookie.
  All admin **writes** go through `app/api/admin/*` Route Handlers protected by
  `requireAdminApi()`.
- **Route Handlers** (`app/api/**`) — the only place that touches privileged
  secrets (Appwrite API key, Razorpay secret, Resend key, signing secrets).
- **Appwrite** — Database (catalog, orders, reviews, users…), Storage (product
  & banner images), and Auth (customer identity via **custom tokens**).

## Data-flow diagram

```
                              BROWSER (Next.js client components)
                                       |
      ┌────────────────────────────────┼──────────────────────────────────┐
      │                                │                                   │
      │ (A) Appwrite Web SDK           │ (B) fetch() to Next Route Handlers│
      │  session-scoped, read-only     │  app/api/**  (server-only secrets)│
      ▼                                ▼                                   │
┌───────────────┐            ┌──────────────────────────┐                 │
│ Appwrite Cloud│◄───────────│ Next.js Route Handlers   │                 │
│  - Database   │  API key   │  (node runtime)          │                 │
│  - Storage    │  / JWT     │                          │                 │
│  - Auth       │            │  ├─ /api/auth/otp/request │──► Resend(email)│
└───────────────┘            │  ├─ /api/auth/session     │   OTP delivery  │
        ▲                    │  ├─ /api/checkout/order   │──► Razorpay     │
        │                    │  ├─ /api/checkout/verify  │   Orders + sig  │
        │ Server Components  │  ├─ /api/reviews          │                 │
        │ read via services/ │  └─ /api/admin/*          │                 │
        └────────────────────┴──────────────────────────┘                 │
                                       ▲                                   │
                                       └───────────────────────────────────┘
```

- **(A)** The browser talks to Appwrite **directly** with the Web SDK only for
  its own session (e.g. minting a JWT via `account.createJWT()`, creating a
  session from a custom token). Appwrite document permissions enforce access.
- **(B)** Anything needing a privileged secret goes through a Route Handler.
  The handler uses `createAdminClient()` (API key) or `createJWTClient(jwt)` /
  `getUserIdFromRequest(req)` to act as, or verify, the current user.
- Server Components fetch catalog/CMS/order data through `services/*`, which use
  the server Appwrite client and **fall back to fixtures** when Appwrite is not
  configured.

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
    auth/session      Verify OTP -> Appwrite custom token
    checkout/order    Create pending + Razorpay order
    checkout/verify   Verify signature, confirm, decrement stock
    reviews           Verified-buyer reviews
    admin/*           Admin CRUD (guarded)
  layout.tsx          Root layout + metadata
  globals.css         Tailwind v4 tokens & theme

components/
  ui/                 shadcn/ui primitives (Button, Input, Dialog, …)
  product/ layout/    ProductCard/Grid/Price/StarRating, Section, header, footer

features/             Client-side feature modules (hooks + interactive UI)
  auth/               useOtp, session-context, auth-modal-context
  cart/               Zustand cart store
  catalog/            hero, category strip, search, filters, product actions
  checkout/           address form, useRazorpay
  orders/ reviews/ admin/ account/

lib/
  appwrite/           client.ts (browser SDK), server.ts (admin/JWT clients)
  admin/session.ts    Signed admin cookie helpers
  otp.ts email.ts razorpay.ts   Integration helpers
  env.ts              Env loader + *Enabled flags (graceful degradation)
  constants.ts utils.ts validations.ts
  data/               Fixtures used when Appwrite is unconfigured
  seo/                Product JSON-LD

services/             Server-only data access (catalog, cms, orders, admin-*)
types/                Shared TypeScript types
scripts/              setup-appwrite.ts (schema as code), seed.ts
```

## Rendering strategy

| Area | Strategy | Why |
| --- | --- | --- |
| Home, shop, product, categories, CMS pages | **Server Components** reading `services/*` | SEO, fast first paint, no client data waterfall |
| Cart, filters, instant search, variant selector, checkout, review form | **Client Components** (islands) | Need hooks / interactivity / browser APIs |
| Product & admin API | **Route Handlers**, `runtime = "nodejs"` | Access Node crypto + privileged secrets |
| Admin list/mutation routes | `dynamic = "force-dynamic"` | Always reflect the latest data; cookie-gated |
| Session / auth modal / cart | **React Context + Zustand** | Cross-tree client state; cart persists locally |

Client state that persists (the cart) is guarded against hydration mismatch —
counts render only after mount. Orders store `items` and `address` as **JSON
strings** in Appwrite; server services hydrate them to objects, and any client
that reads an order directly must `JSON.parse` them.
