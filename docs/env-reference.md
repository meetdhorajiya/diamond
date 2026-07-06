# Environment variable reference

Copy `.env.example` to **`.env.local`** (read by Next.js at dev/build/runtime)
and to **`.env`** (read by the `tsx` scripts `npm run setup` / `npm run seed`
via `dotenv/config`). Keep both files in sync.

**Scope:**

- **client** — prefixed `NEXT_PUBLIC_`, inlined into the browser bundle at build
  time. Safe to expose.
- **server** — read only in Route Handlers / server code / scripts. **Never**
  expose to the client.

**Required?:**

- **yes** — the app cannot function correctly without it.
- **dev-optional** — may be omitted locally (the feature degrades to a mock or
  disabled state), but is **required in production** for that feature.

| Variable | Scope | Required? | Default (if unset) | Description |
| --- | --- | --- | --- | --- |
| `NEXT_PUBLIC_APPWRITE_ENDPOINT` | client | yes | `https://cloud.appwrite.io/v1` | Appwrite API endpoint. Cloud default shown; set to your instance URL if self-hosting. |
| `NEXT_PUBLIC_APPWRITE_PROJECT_ID` | client | yes | `""` | Appwrite project id (Console → Project → Settings). |
| `NEXT_PUBLIC_APPWRITE_DATABASE_ID` | client | yes | `tebha` | App database id. `npm run setup` creates it if missing. |
| `APPWRITE_API_KEY` | server | yes | `""` | Privileged API key with databases + storage + users scopes. Used by Route Handlers and setup/seed scripts. |
| `BREVO_API_KEY` | server | dev-optional | `""` | Brevo transactional email API key (sends login OTP). Unset ⇒ mock OTP `000000`, no email. |
| `BREVO_SENDER_EMAIL` | server | dev-optional | `no-reply@tebha.in` | Verified Brevo sender identity for outbound email. |
| `BREVO_SENDER_NAME` | server | no | `Tebha` | Display name on outbound email. |
| `AUTH_OTP_SECRET` | server | yes | `dev-insecure-otp-secret-change-me` | Signs/verifies the OTP cookie (HMAC key). Set a long random string in production. |
| `RAZORPAY_KEY_ID` | server | dev-optional | `""` | Razorpay key id, used server-side to create orders. |
| `RAZORPAY_KEY_SECRET` | server | dev-optional | `""` | Razorpay key secret, used to create orders and verify signatures. |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | client | dev-optional | `""` | Public copy of the Razorpay key id for the browser checkout. Must equal `RAZORPAY_KEY_ID`. |
| `ADMIN_SESSION_SECRET` | server | yes | `dev-insecure-admin-secret-change-me` | Signs the admin session cookie (HMAC key). Set a long random string in production. |
| `NEXT_PUBLIC_SITE_URL` | client | yes | `http://localhost:3000` | Canonical site URL — absolute links, SEO metadata, emails. |

## Feature-enable logic

`lib/env.ts` derives boolean flags that the app checks at runtime:

| Flag | True when | Effect when false |
| --- | --- | --- |
| `appwritePublicEnabled` | project id + endpoint set | Browser Appwrite SDK inert |
| `appwriteServerEnabled` | `APPWRITE_API_KEY` set **and** public enabled | Data reads fall back to fixtures; login/checkout return 503 |
| `brevoEnabled` | `BREVO_API_KEY` + `BREVO_SENDER_EMAIL` set | OTP uses mock code `000000` (`useMockOtp = true`) |
| `razorpayEnabled` | `NEXT_PUBLIC_RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET` set | Checkout disabled (503) |

`integrationStatus()` reports each integration as `live` / `mock` /
`public-only` / `disabled` and is logged once at server boot.

## Generating secrets

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Use distinct random values for `AUTH_OTP_SECRET` and `ADMIN_SESSION_SECRET`.

## Vercel note

Add every variable in **Project → Settings → Environment Variables**. The
`NEXT_PUBLIC_*` values are baked in at **build time**, so a change to them
requires a redeploy.
