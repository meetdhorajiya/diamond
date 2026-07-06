import "server-only";

import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  SESSION_REFRESH_COOKIE,
  ACCESS_MAX_AGE,
  REFRESH_MAX_AGE,
  cookieOptions,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
} from "@/lib/auth-tokens";
import type { SessionUser } from "@/types";

/**
 * Customer sessions, fully in Next.js (no Appwrite Auth). Node-side wrappers
 * around the edge-safe token primitives in `lib/auth-tokens.ts`.
 */

/** Issue a fresh access + refresh cookie pair for a user. */
export async function setSession(user: SessionUser): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, await signAccessToken(user), cookieOptions(ACCESS_MAX_AGE));
  jar.set(SESSION_REFRESH_COOKIE, await signRefreshToken(user), cookieOptions(REFRESH_MAX_AGE));
}

export async function clearSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(SESSION_REFRESH_COOKIE);
}

/** The current customer from the access cookie, or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifyAccessToken(token);
}

/** Convenience for API routes: 401-guard helper returns the user id or null. */
export async function getSessionUserId(): Promise<string | null> {
  return (await getSessionUser())?.id ?? null;
}
