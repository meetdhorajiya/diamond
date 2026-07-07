import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { serverEnv } from "@/lib/env";
import { SESSION_COOKIE, SESSION_REFRESH_COOKIE } from "@/lib/constants";
import type { SessionUser } from "@/types";

/**
 * Edge-safe JWT primitives (no `server-only`, no `next/headers`) so both the
 * Node session helpers and the edge middleware can sign/verify tokens.
 *
 * Both tokens carry the identity claims (email, name) so the middleware can
 * re-mint an access token from the refresh token WITHOUT a database round-trip
 * (Mongoose cannot run on the edge).
 */

export const ACCESS_MAX_AGE = 30 * 60; // 30 min (seconds)
export const REFRESH_MAX_AGE = 30 * 24 * 60 * 60; // 30 days (seconds)
const ACCESS_TTL = "30m";
const REFRESH_TTL = "30d";

const key = new TextEncoder().encode(serverEnv.sessionSecret);

export { SESSION_COOKIE, SESSION_REFRESH_COOKIE };

export function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

interface Claims extends JWTPayload {
  email: string;
  name?: string;
  type: "access" | "refresh";
}

export async function signAccessToken(user: SessionUser): Promise<string> {
  return new SignJWT({ email: user.email, name: user.name, type: "access" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(ACCESS_TTL)
    .sign(key);
}

export async function signRefreshToken(user: SessionUser): Promise<string> {
  return new SignJWT({ email: user.email, name: user.name, type: "refresh" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(REFRESH_TTL)
    .sign(key);
}

async function verify(token: string, type: "access" | "refresh"): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify<Claims>(token, key);
    if (payload.type !== type || !payload.sub) return null;
    return { id: payload.sub, email: payload.email, name: payload.name };
  } catch {
    return null;
  }
}

export function verifyAccessToken(token: string): Promise<SessionUser | null> {
  return verify(token, "access");
}

export function verifyRefreshToken(token: string): Promise<SessionUser | null> {
  return verify(token, "refresh");
}
