# Authentication

Tebha has two independent auth systems:

1. **Customer auth** — passwordless **email + OTP**, bridged to an Appwrite
   session via a **custom token**.
2. **Admin auth** — **email + password**, stored as a **signed cookie**.

---

## Customer auth: email OTP → Appwrite custom-token bridge

Customers never set a password. They prove ownership of an email address with a
6-digit one-time code, and the server exchanges that proof for a real Appwrite
session. Appwrite document permissions secure everything thereafter.

### Components

| Piece | File | Role |
| --- | --- | --- |
| OTP request handler | `app/api/auth/otp/request/route.ts` | Generate code, store signed cookie, email it |
| Session handler (bridge) | `app/api/auth/session/route.ts` | Verify code, find/create Appwrite user, mint custom token |
| OTP crypto + cookie store | `lib/otp.ts` | HMAC hashing, signing, verification |
| Email sender | `lib/brevo.ts` | Branded OTP email via Brevo |
| Client hook | `features/auth/use-otp.ts` | Drives the two-step UI, creates the session |

### The signed-cookie OTP store

There is **no OTP database table**. The OTP lives entirely in a signed,
HTTP-only cookie (`tebha_otp`), so the flow is stateless and horizontally
scalable. `lib/otp.ts`:

- Generates a 6-digit code (`generateOtp`).
- Stores only a **hash** of the code bound to the email
  (`hashOtp` = `HMAC-SHA256(secret, "email:code")`) — the raw code is never
  persisted.
- Serializes the payload `{ email, hash, exp, attempts, issued }` and appends an
  HMAC signature (`signOtp`), so the cookie is **tamper-proof**.
- Verifies with **constant-time** comparison (`readOtp`, `verifyOtpCode`).

Guards baked into the payload:

| Guard | Value | Enforced in |
| --- | --- | --- |
| TTL | 10 minutes (`OTP_TTL_MS`) | `exp` checked in session route |
| Max attempts | 5 (`MAX_OTP_ATTEMPTS`) | `attempts` incremented on wrong code |
| Resend cooldown | 30 s (`OTP_RESEND_COOLDOWN_MS`) | `issued` checked in request route |

The signing/hashing key is `AUTH_OTP_SECRET`.

### Step-by-step

```
1. Client: sendOtp(email)  ──► POST /api/auth/otp/request { email }
     - Reject if a cookie exists and was issued < 30 s ago (429).
     - code = mock ? "000000" : random 6 digits
     - Set signed cookie tebha_otp { email, hash(code), exp, attempts:0, issued }
     - If Brevo configured: sendOtpEmail(email, code); else skip (mock)
     - Respond { ok: true, mock }

2. Client: verifyOtp(code) ──► POST /api/auth/session { email, code }
     - Read + verify cookie signature; must match email (else 401 "request new")
     - Expired -> delete cookie, 401
     - attempts >= 5 -> delete cookie, 429
     - verifyOtpCode(email, code, hash):
         wrong -> re-issue cookie with attempts+1, 401
         right -> delete cookie (single-use)
     - Find Appwrite user by email, or create one; mark email verified
     - Ensure a `users` profile document exists (owner-scoped permissions)
     - token = users.createToken(userId)         ◄── Appwrite CUSTOM TOKEN
     - Respond { userId, secret: token.secret }

3. Client: account.createSession(userId, secret)  ◄── Web SDK
     - Exchanges the custom token for a real Appwrite session cookie.
     - session-context refreshes; the user is now logged in.
```

### Why a custom token?

Appwrite's **custom token** flow lets a trusted server (holding the API key)
vouch for a user without knowing a password. The server confirms the email via
OTP, then asks Appwrite to mint a short-lived token; the browser redeems it for
a normal session. From that point, all reads/writes go through the Appwrite Web
SDK and are constrained by **document-level permissions** — the user can only
touch their own addresses, orders, and reviews.

### Client-side session & gating

- `useSession()` (`features/auth/session-context`) exposes
  `{ user, loading, refresh, logout }`.
- `useAuthModal()` exposes `requireLogin(cb?)` and `withAuth(action)` to run an
  action only when logged in (opening the login modal otherwise).

### Dev-mock (no Brevo)

When `BREVO_API_KEY` / `BREVO_SENDER_EMAIL` are unset, `brevoEnabled` is false
and the request route runs in **mock mode**: the code is the fixed value
**`000000`**, no email is sent, and the response includes `mock: true` so the UI
can hint the tester. The verify step is unchanged. This requires Appwrite to be
configured (the bridge needs `users.createToken`); without Appwrite,
`/api/auth/session` returns **503**.

---

## Admin auth: email + password + signed cookie

Admins log in with a **password**, not OTP. Sessions are a stateless signed
cookie — no server-side session store.

| Piece | File | Role |
| --- | --- | --- |
| Login/logout handler | `app/api/admin/auth/route.ts` | `POST` login, `DELETE` logout |
| Credential check | `services/admin-auth.ts` | bcrypt compare vs `admin_users` (or dev admin) |
| Session cookie helpers | `lib/admin/session.ts` | Sign / parse / guard |

### Flow

```
POST /api/admin/auth { email, password }
  - verifyAdminCredentials():
      Appwrite configured -> look up admin_users by email, bcrypt.compare
      not configured       -> dev admin: admin@tebha.in / admin123
  - On success: createAdminToken({ id, email, name, role })
      payload { ...admin, exp: now + 12h }, base64url + HMAC(ADMIN_SESSION_SECRET)
  - Set HTTP-only cookie `tebha_admin` (12 h)
  - Respond { ok, admin: { name, role } }

DELETE /api/admin/auth
  - clearAdminCookie()  (logout)
```

### Guarding admin routes

- **API routes**: `requireAdminApi()` returns the session or `null`; the caller
  responds **401** when null. Every `app/api/admin/*` write is behind this.
- **Pages**: `getAdminSession()` in the `app/admin/(protected)/layout.tsx`
  redirects unauthenticated visitors to `/admin/login`.
- The cookie is signed with `ADMIN_SESSION_SECRET`; a tampered or expired token
  parses to `null`.

Admin data is **never** written straight from client components — it always
flows through `requireAdminApi()`-guarded Route Handlers using
`createAdminClient()`.
