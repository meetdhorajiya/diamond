import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_REFRESH_COOKIE,
  ACCESS_MAX_AGE,
  REFRESH_MAX_AGE,
  cookieOptions,
  verifyAccessToken,
  verifyRefreshToken,
  signAccessToken,
  signRefreshToken,
} from "@/lib/auth-tokens";
import { rateLimit } from "@/lib/rate-limit";

// ---- Global rate limiting ---------------------------------------------------
// Per-IP, per-tier request caps enforced for every matched request (all env
// overrides are optional). Sensitive auth/checkout endpoints get the tightest
// budget, other API routes a moderate one, and everything else a generous
// catch-all that only trips on abuse/bots. Counters are in-memory per instance
// (see lib/rate-limit) - fine for single-instance / Vercel Free Tier setups.
const toInt = (v: string | undefined, fallback: number): number => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : fallback;
};
const RL_WINDOW_MS = toInt(process.env.RATE_LIMIT_WINDOW_MS, 60_000);
const RL_MAX = toInt(process.env.RATE_LIMIT_MAX, 600);
const RL_API_MAX = toInt(process.env.RATE_LIMIT_API_MAX, 100);
const RL_AUTH_MAX = toInt(process.env.RATE_LIMIT_AUTH_MAX, 20);

/** Best-effort client IP from proxy headers (falls back to a shared bucket). */
function clientIp(request: NextRequest): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]!.trim();
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

/** Pick the rate-limit tier (name + budget) for a request path. */
function tierFor(pathname: string): { name: string; limit: number } {
  if (pathname.startsWith("/api/auth") || pathname.startsWith("/api/checkout")) {
    return { name: "auth", limit: RL_AUTH_MAX };
  }
  if (pathname.startsWith("/api/")) return { name: "api", limit: RL_API_MAX };
  return { name: "app", limit: RL_MAX };
}

/**
 * Next.js Proxy:
 *  1. Global per-IP rate limiting (returns 429 when a tier budget is exceeded).
 *  2. Silent session refresh: when the access cookie is missing/expired but the
 *     refresh cookie is valid, re-mint the access cookie (no DB needed - the
 *     refresh token carries the identity claims). Runs before every page/route
 *     so RSC always sees a valid session.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // ---- 1. Rate limit ----
  const tier = tierFor(pathname);
  const rl = rateLimit(`${clientIp(request)}:${tier.name}`, tier.limit, RL_WINDOW_MS);
  if (!rl.ok) {
    const message = "Too many requests. Please slow down and try again shortly.";
    const response = pathname.startsWith("/api/")
      ? NextResponse.json({ error: message }, { status: 429 })
      : new NextResponse(message, {
          status: 429,
          headers: { "content-type": "text/plain; charset=utf-8" },
        });
    response.headers.set("retry-after", String(rl.retryAfter));
    response.headers.set("x-ratelimit-limit", String(rl.limit));
    response.headers.set("x-ratelimit-remaining", "0");
    return response;
  }

  // ---- 2. Session refresh ----
  const access = request.cookies.get(SESSION_COOKIE)?.value;
  if (access && (await verifyAccessToken(access))) {
    return NextResponse.next();
  }

  const refresh = request.cookies.get(SESSION_REFRESH_COOKIE)?.value;
  const user = refresh ? await verifyRefreshToken(refresh) : null;
  if (!user) return NextResponse.next();

  const token = await signAccessToken(user);
  // Reflect into the current request so this render sees the fresh session...
  request.cookies.set(SESSION_COOKIE, token);
  const response = NextResponse.next({ request });
  // ...and send it to the browser.
  response.cookies.set(SESSION_COOKIE, token, cookieOptions(ACCESS_MAX_AGE));
  // Rotate the refresh cookie too (sliding window) so an active user's
  // session keeps getting extended; only the browser copy needs updating.
  const refreshToken = await signRefreshToken(user);
  response.cookies.set(SESSION_REFRESH_COOKIE, refreshToken, cookieOptions(REFRESH_MAX_AGE));
  return response;
}

export const config = {
  // Skip static assets and image files; run everywhere else.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|placeholder.svg|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
