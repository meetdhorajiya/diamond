# Environment variable reference

Copy `.env.example` to **`.env`** and fill in real values. A **single `.env`** is
read by **both** Next.js (dev/build/runtime) and the `tsx` scripts
(`npm run setup` / `npm run seed`, via `dotenv/config`) — you only need this one
file.

**Scope:**

- **client** — prefixed `NEXT_PUBLIC_`, inlined into the browser bundle at build
  time. Safe to expose.
- **server** — read only in Route Handlers / server code / scripts. **Never**
  expose to the client.

**Required?:**

- **yes** — the app cannot function correctly without it.
- **dev-optional** — may be omitted locally (the feature degrades to a mock or
  disabled state), but is **required in production** for that feature.
- **no** — a purely optional override with a sensible built-in default.

| Variable | Scope | Required? | Default (if unset) | Description |
| --- | --- | --- | --- | --- |
| `MONGODB_URI` | server | yes | `""` | MongoDB Atlas SRV connection string — the app database (Mongoose). Unset ⇒ catalog/CMS fall back to fixtures; auth/checkout/admin return 503. |
| `SESSION_SECRET` | server | yes | `dev-insecure-session-secret-change-me` | Signs/verifies the customer session JWTs (access + refresh cookies, via `jose`). Set a long random string in production. |
| `NEXT_PUBLIC_APPWRITE_ENDPOINT` | client | yes | `https://cloud.appwrite.io/v1` | Appwrite API endpoint (Storage only). Cloud default shown; set to your instance URL if self-hosting. |
| `NEXT_PUBLIC_APPWRITE_PROJECT_ID` | client | yes | `""` | Appwrite project id (Console → Project → Settings). Used to build public image view URLs. |
| `APPWRITE_API_KEY` | server | yes | `""` | Appwrite API key with **Storage** scopes only (buckets + files read/write). Used by the admin image-upload route and by `npm run setup` (auto-creates the buckets). |
| `RESEND_API_KEY` | server | dev-optional | `""` | Resend API key (sends login OTP). Unset ⇒ mock OTP `000000`, no email. |
| `EMAIL_FROM` | server | dev-optional | `Tebha <onboarding@resend.dev>` | Sender identity `Name <email>`. `onboarding@resend.dev` needs no domain (test mode delivers only to the account owner). |
| `AUTH_OTP_SECRET` | server | yes | `dev-insecure-otp-secret-change-me` | Signs/verifies the OTP cookie (HMAC key). Set a long random string in production. |
| `NEXT_PUBLIC_PAYMENT_UPI_ID` | client | dev-optional | `""` | **Dummy payment** — UPI VPA shown on the checkout page for out-of-band payment. Display only; no gateway. |
| `NEXT_PUBLIC_PAYMENT_UPI_NAME` | client | dev-optional | `""` | **Dummy payment** — payee name shown next to the UPI id. Display only. |
| `NEXT_PUBLIC_PAYMENT_CARD_NUMBER` | client | dev-optional | `""` | **Dummy payment** — card number shown on the checkout page. Display only; no gateway. |
| `NEXT_PUBLIC_PAYMENT_CARD_EXPIRY` | client | dev-optional | `""` | **Dummy payment** — card expiry (MM/YY) shown on the checkout page. Display only. |
| `NEXT_PUBLIC_PAYMENT_CARD_CVV` | client | dev-optional | `""` | **Dummy payment** — card CVV shown on the checkout page. Display only. |
| `NEXT_PUBLIC_PAYMENT_CARD_NAME` | client | dev-optional | `""` | **Dummy payment** — cardholder name shown on the checkout page. Display only. |
| `RATE_LIMIT_WINDOW_MS` | server | no | `60000` | Rolling window (ms) for the in-memory per-IP rate limiter in `middleware.ts`. |
| `RATE_LIMIT_MAX` | server | no | `600` | Max requests per window for non-`/api` routes (per IP). |
| `RATE_LIMIT_API_MAX` | server | no | `100` | Max requests per window for `/api/*` routes other than auth/checkout (per IP). |
| `RATE_LIMIT_AUTH_MAX` | server | no | `20` | Max requests per window for `/api/auth/*` and `/api/checkout/*` (per IP). |
| `ADMIN_SESSION_SECRET` | server | yes | `dev-insecure-admin-secret-change-me` | Signs the admin session cookie (HMAC key). Set a long random string in production. |
| `NEXT_PUBLIC_SITE_URL` | client | yes | `http://localhost:3000` | Canonical site URL — absolute links, SEO metadata, emails. |

## Feature-enable logic

`lib/env.ts` derives boolean flags that the app checks at runtime. Each flag is
true only when **all** of its keys are set to a non-empty value:

| Flag | True when | Effect when false |
| --- | --- | --- |
| `mongoEnabled` | `MONGODB_URI` set | Catalog/CMS reads fall back to bundled **fixtures**; auth/checkout/admin data routes return **503** |
| `appwriteStorageEnabled` | `APPWRITE_API_KEY` **and** `NEXT_PUBLIC_APPWRITE_PROJECT_ID` set | Image upload returns a clear error; existing image URLs still render |
| `emailEnabled` | `RESEND_API_KEY` set | OTP uses mock code `000000` (`useMockOtp = true`), no email sent |

`integrationStatus()` reports each integration as `live` / `fixtures` / `mock` /
`disabled` and is logged once at server boot.

> **Payments are a dummy flow.** There is **no payment gateway**. Checkout is
> gated only by `mongoEnabled` (503 when Mongo is unconfigured); the customer pays
> out-of-band using the static UPI/card details from the `NEXT_PUBLIC_PAYMENT_*`
> variables, and the order is confirmed immediately. See
> [`payment-flow.md`](payment-flow.md).

> **Note:** the old `appwritePublicEnabled` / `appwriteServerEnabled` flags are
> **gone**. Data availability is now governed solely by `mongoEnabled`;
> Appwrite's flag (`appwriteStorageEnabled`) only gates image uploads.

## Generating secrets

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Use distinct random values for `SESSION_SECRET`, `AUTH_OTP_SECRET`, and
`ADMIN_SESSION_SECRET`.

## Vercel note

Add every variable in **Project → Settings → Environment Variables**. The
`NEXT_PUBLIC_*` values are baked in at **build time**, so a change to them
requires a redeploy. For Atlas, allow network access from `0.0.0.0/0` — Vercel's
egress IPs are dynamic.
