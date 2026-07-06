import "server-only";

import crypto from "node:crypto";
import { cookies } from "next/headers";
import { serverEnv } from "@/lib/env";
import { ADMIN_SESSION_COOKIE } from "@/lib/constants";

const TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

export interface AdminSession {
  id: string;
  email: string;
  name: string;
  role: "admin" | "manager";
  exp: number;
}

function sign(body: string): string {
  return crypto.createHmac("sha256", serverEnv.adminSessionSecret).update(body).digest("base64url");
}

/** Create a signed admin session cookie value. */
export function createAdminToken(admin: Omit<AdminSession, "exp">): string {
  const payload: AdminSession = { ...admin, exp: Date.now() + TTL_MS };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

function parse(value: string | undefined): AdminSession | null {
  if (!value) return null;
  const [body, sig] = value.split(".");
  if (!body || !sig) return null;
  const expected = sign(body);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const session = JSON.parse(Buffer.from(body, "base64url").toString()) as AdminSession;
    if (Date.now() > session.exp) return null;
    return session;
  } catch {
    return null;
  }
}

/** Read the current admin session from cookies (server components / routes). */
export async function getAdminSession(): Promise<AdminSession | null> {
  const jar = await cookies();
  return parse(jar.get(ADMIN_SESSION_COOKIE)?.value);
}

export async function setAdminCookie(token: string): Promise<void> {
  const jar = await cookies();
  jar.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: TTL_MS / 1000,
  });
}

export async function clearAdminCookie(): Promise<void> {
  const jar = await cookies();
  jar.delete(ADMIN_SESSION_COOKIE);
}

/** Guard for admin API routes; returns the session or null (caller 401s). */
export async function requireAdminApi(): Promise<AdminSession | null> {
  return getAdminSession();
}
