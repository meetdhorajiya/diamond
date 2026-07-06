import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_REFRESH_COOKIE, verifyRefreshToken } from "@/lib/auth-tokens";
import { setSession } from "@/lib/session";

export const runtime = "nodejs";

/** Explicitly re-mint the session from the refresh cookie. */
export async function POST() {
  const jar = await cookies();
  const user = await verifyRefreshToken(jar.get(SESSION_REFRESH_COOKIE)?.value ?? "");
  if (!user) return NextResponse.json({ user: null }, { status: 401 });
  await setSession(user);
  return NextResponse.json({ user });
}
