import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_REFRESH_COOKIE,
  ACCESS_MAX_AGE,
  cookieOptions,
  verifyAccessToken,
  verifyRefreshToken,
  signAccessToken,
} from "@/lib/auth-tokens";

/**
 * Silent session refresh at the edge: when the access cookie is missing/expired
 * but the refresh cookie is valid, re-mint the access cookie (no DB needed — the
 * refresh token carries the identity claims). Runs before every page/route so
 * RSC always sees a valid session.
 */
export async function middleware(request: NextRequest) {
  const access = request.cookies.get(SESSION_COOKIE)?.value;
  if (access && (await verifyAccessToken(access))) {
    return NextResponse.next();
  }

  const refresh = request.cookies.get(SESSION_REFRESH_COOKIE)?.value;
  const user = refresh ? await verifyRefreshToken(refresh) : null;
  if (!user) return NextResponse.next();

  const token = await signAccessToken(user);
  // Reflect into the current request so this render sees the fresh session…
  request.cookies.set(SESSION_COOKIE, token);
  const response = NextResponse.next({ request });
  // …and send it to the browser.
  response.cookies.set(SESSION_COOKIE, token, cookieOptions(ACCESS_MAX_AGE));
  return response;
}

export const config = {
  // Skip static assets and image files; run everywhere else.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|placeholder.svg|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
