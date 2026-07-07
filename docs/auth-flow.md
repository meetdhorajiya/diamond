# Authentication

Tebha has two independent auth systems, both **fully inside Next.js** - there is
no Appwrite Auth anymore:

1. **Customer auth** - passwordless **email + OTP**, exchanged for a pair of
   **signed JWT cookies** (access + refresh).
2. **Admin auth** - **email + password**, stored as a **signed cookie**.

---

## Customer auth: email OTP → JWT-cookie session

Customers never set a password. They prove ownership of an email address with a
6-digit one-time code; the server then upserts a MongoDB user and issues an
**HttpOnly access + refresh cookie pair**. Every subsequent same-origin request
carries the access cookie automatically - there is **no Bearer-JWT flow** and the
browser never talks to Appwrite for identity.

### Components

| Piece | File | Role |
| --- | --- | --- |
| OTP request handler | `app/api/auth/otp/request/route.ts` | Generate code, store signed cookie, email it |
| Session handler | `app/api/auth/session/route.ts` | Verify code, upsert Mongo user, set JWT cookies |
| OTP crypto + cookie store | `lib/otp.ts` | HMAC hashing, signing, verification |
| Email sender | `lib/email.ts` | Branded OTP email via Resend |
| Session cookie helpers (Node) | `lib/session.ts` | `setSession` / `clearSession` / `getSessionUser` / `getSessionUserId` |
| JWT primitives (edge-safe) | `lib/auth-tokens.ts` | `jose` sign/verify for access + refresh tokens |
| Edge refresh | `middleware.ts` | Silently re-mint the access cookie from the refresh cookie |
| Client hook | `features/auth/use-otp.ts` | Drives the two-step UI, refreshes session context |

### The signed-cookie OTP store

There is **no OTP database table**. The OTP lives entirely in a signed,
HTTP-only cookie (`tebha_otp`), so the flow is stateless and horizontally
scalable. `lib/otp.ts`:

- Generates a 6-digit code (`generateOtp`).
- Stores only a **hash** of the code bound to the email
  (`hashOtp` = `HMAC-SHA256(secret, "email:code")`) - the raw code is never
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

The OTP signing/hashing key is `AUTH_OTP_SECRET`.

### The session cookies

Two HttpOnly, SameSite=Lax cookies signed with `SESSION_SECRET` (HS256, via
`jose`). Both carry the identity claims (`sub` = user id, `email`, `name`) so the
edge middleware can refresh **without a DB hit** (Mongoose can't run on the edge).

| Cookie | Const | Lifetime | Purpose |
| --- | --- | --- | --- |
| `tebha_session` | `SESSION_COOKIE` | 30 min (`ACCESS_MAX_AGE`) | Access token - identifies the request's user |
| `tebha_refresh` | `SESSION_REFRESH_COOKIE` | 90 days (`REFRESH_MAX_AGE`) | Refresh token - re-mints the access token |

`secure` is on in production. Server code reads the current user with
`getSessionUser()` / `getSessionUserId()` from `lib/session.ts`.

### Step-by-step

```
1. Client: sendOtp(email)  ──► POST /api/auth/otp/request { email }
     - Reject if a cookie exists and was issued < 30 s ago (429).
     - code = mock ? "000000" : random 6 digits
     - Set signed cookie tebha_otp { email, hash(code), exp, attempts:0, issued }
     - If Resend configured: sendOtpEmail(email, code); else skip (mock)
     - Respond { ok: true, mock }

2. Client: verifyOtp(code) ──► POST /api/auth/session { email, code }
     - 503 if Mongo is not configured (the upsert needs the database)
     - Read + verify cookie signature; must match email (else 401 "request new")
     - Expired -> delete cookie, 401
     - attempts >= 5 -> delete cookie, 429
     - verifyOtpCode(email, code, hash):
         wrong -> re-issue cookie with attempts+1, 401
         right -> delete cookie (single-use)
     - await dbConnect(); upsert the Mongo user by email (create if missing),
       mark emailVerified
     - setSession({ id, email, name }):
         set tebha_session (access, 30m) + tebha_refresh (refresh, 90d)
     - Respond { ok: true, user }

3. Client: session-context refresh()
     - Reads the current user; the login modal closes and the UI updates. No SDK
       call and no token handling in the browser - the cookies are HttpOnly.
```

### Why cookies (not Bearer JWTs)?

The access/refresh cookies are **HttpOnly**, so JavaScript can't read or exfiltrate
them, and they're sent automatically on same-origin `fetch()`. The client never
mints, stores, or forwards a token; Route Handlers simply call `getSessionUserId()`.
Ownership checks (my orders / my addresses / my reviews) are enforced **server-side**
by filtering Mongo queries on the session user id.

### Silent refresh in middleware

`middleware.ts` runs at the edge before every page/route:

```
access = cookie tebha_session
if access is present AND verifies  -> continue (fast path)
else:
  refresh = cookie tebha_refresh
  user = refresh ? verifyRefreshToken(refresh) : null
  if !user -> continue (anonymous)
  token = signAccessToken(user)
  reflect token into the current request (this render sees it)
  set tebha_session on the response (browser gets the fresh cookie)
```

This keeps access tokens short-lived (30 min) while the user stays logged in for
up to 90 days, with **zero** database round-trips on the edge.

### Client-side session & gating

- `useSession()` (`features/auth/session-context`) exposes
  `{ user, loading, refresh, logout }`.
- `useAuthModal()` exposes `requireLogin(cb?)` and `withAuth(action)` to run an
  action only when logged in (opening the login modal otherwise).

### Logout

`clearSession()` (via the logout route) deletes both `tebha_session` and
`tebha_refresh`. With no valid refresh cookie, the middleware can no longer
re-mint an access token, so the user is fully signed out.

### Dev-mock (no Resend)

When `RESEND_API_KEY` is unset, `emailEnabled` is false and the request route
runs in **mock mode**: the code is the fixed value **`000000`**, no email is
sent, and the response includes `mock: true` so the UI can hint the tester. The
verify step is unchanged, but it still requires **MongoDB** (to upsert the user);
without `MONGODB_URI`, `/api/auth/session` returns **503**.

---

## Admin auth: email + password + signed cookie

Admins log in with a **password**, not OTP. Sessions are a stateless signed
cookie - no server-side session store. This system is **unchanged** by the
migration except that credentials are now checked against MongoDB.

| Piece | File | Role |
| --- | --- | --- |
| Login/logout handler | `app/api/admin/auth/route.ts` | `POST` login, `DELETE` logout |
| Credential check | `services/admin-auth.ts` | bcrypt compare vs `admin_users` (or dev admin) |
| Session cookie helpers | `lib/admin/session.ts` | Sign / parse / guard |

### Flow

```
POST /api/admin/auth { email, password }
  - verifyAdminCredentials():
      Mongo configured -> look up admin_users by email, bcrypt.compare
      not configured    -> dev admin: admin@tebha.in / admin123
  - On success: createAdminToken({ id, email, name, role })
      payload { ...admin, exp: now + 12h }, base64url + HMAC(ADMIN_SESSION_SECRET)
  - Set HTTP-only cookie tebha_admin (12 h)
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

Admin data is **never** written straight from client components - it always
flows through `requireAdminApi()`-guarded Route Handlers.
