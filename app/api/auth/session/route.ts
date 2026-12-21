import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { dbConnect } from "@/lib/mongodb";
import { UserModel, toDTO } from "@/models";
import { isDev, mongoEnabled } from "@/lib/env";
import { setSession } from "@/lib/session";
import {
  OTP_COOKIE,
  MAX_OTP_ATTEMPTS,
  getDevDemoUser,
  readOtp,
  signOtp,
  verifyOtpCode,
} from "@/lib/otp";
import type { SessionUser, UserProfile } from "@/types";

export const runtime = "nodejs";

const schema = z.object({
  email: z.string().trim().toLowerCase().email(),
  code: z.string().trim().regex(/^\d{6}$/),
});

/**
 * Verify the emailed OTP, then find/create the MongoDB user and open a Next.js
 * session (HttpOnly cookie). No Appwrite, no custom token - the cookie set here
 * authenticates all subsequent same-origin requests.
 */
export async function POST(req: Request) {
  if (!mongoEnabled && !isDev) {
    return NextResponse.json(
      { error: "Login is unavailable - the database is not configured." },
      { status: 503 },
    );
  }

  let email: string, code: string;
  try {
    ({ email, code } = schema.parse(await req.json()));
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const jar = await cookies();
  const payload = readOtp(jar.get(OTP_COOKIE)?.value);
  if (!payload || payload.email !== email) {
    return NextResponse.json({ error: "Please request a new code." }, { status: 401 });
  }
  if (Date.now() > payload.exp) {
    jar.delete(OTP_COOKIE);
    return NextResponse.json({ error: "This code has expired. Request a new one." }, { status: 401 });
  }
  if (payload.attempts >= MAX_OTP_ATTEMPTS) {
    jar.delete(OTP_COOKIE);
    return NextResponse.json(
      { error: "Too many attempts. Please request a new code." },
      { status: 429 },
    );
  }

  if (!verifyOtpCode(email, code, payload.hash)) {
    // Re-issue the cookie with an incremented attempt counter.
    jar.set(OTP_COOKIE, signOtp({ ...payload, attempts: payload.attempts + 1 }), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: Math.max(1, Math.floor((payload.exp - Date.now()) / 1000)),
    });
    return NextResponse.json({ error: "Incorrect code. Please try again." }, { status: 401 });
  }

  // Success - consume the OTP.
  jar.delete(OTP_COOKIE);

  const demoUser = isDev ? getDevDemoUser(email) : null;

  if (!mongoEnabled) {
    // Dev mode without MongoDB: allow customer demo account and mock users.
    const user: SessionUser = {
      id:
        demoUser?.role === "customer"
          ? demoUser.id
          : `dev-${Buffer.from(email).toString("hex").slice(0, 12)}`,
      email,
      name: demoUser?.role === "customer" ? demoUser.name : undefined,
    };
    await setSession(user);
    return NextResponse.json({ ok: true, user });
  }

  try {
    await dbConnect();

    const profile = toDTO<UserProfile>(
      await UserModel.findOneAndUpdate(
        { email },
        {
          $setOnInsert: {
            email,
            role: "customer",
            ...(demoUser?.role === "customer" ? { name: demoUser.name } : {}),
          },
        },
        { upsert: true, new: true },
      ).lean(),
    );

    if (!profile) throw new Error("User upsert failed");

    const user: SessionUser = {
      id: profile.$id,
      email: profile.email,
      name: profile.name,
    };

    await setSession(user);
    return NextResponse.json({ ok: true, user });
  } catch (err) {
    console.error("[auth/session] login error:", err);
    return NextResponse.json({ error: "Login failed. Please try again." }, { status: 500 });
  }
}
