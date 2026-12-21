import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { dbConnect } from "@/lib/mongodb";
import { UserModel, toDTO } from "@/models";
import { mongoEnabled } from "@/lib/env";
import { setSession } from "@/lib/session";
// Temporarily commented out while using email + password login for client@eva.com
// import { cookies } from "next/headers";
// import {
//   OTP_COOKIE,
//   MAX_OTP_ATTEMPTS,
//   isAllowedCustomerEmail,
//   readOtp,
//   signOtp,
//   verifyOtpCode,
// } from "@/lib/otp";
import type { SessionUser, UserProfile } from "@/types";

export const runtime = "nodejs";

const schema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

/**
 * Verify customer email + password against MongoDB and open a Next.js session.
 */
export async function POST(req: Request) {
  if (!mongoEnabled) {
    return NextResponse.json(
      { error: "Login is unavailable - the database is not configured." },
      { status: 503 },
    );
  }

  let email: string, password: string;
  try {
    ({ email, password } = schema.parse(await req.json()));
  } catch {
    return NextResponse.json({ error: "Enter a valid email and password." }, { status: 400 });
  }

  try {
    await dbConnect();

    const doc = (await UserModel.findOne({ email }).select("+passwordHash").lean()) as
      | (Record<string, unknown> & { passwordHash?: string })
      | null;
    if (!doc || !doc.passwordHash) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const ok = await bcrypt.compare(password, doc.passwordHash);
    if (!ok) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const profile = toDTO<UserProfile>(doc);
    if (!profile) throw new Error("User DTO conversion failed");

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

  // ---- OTP verification (temporarily commented out) ----
  // const jar = await cookies();
  // const payload = readOtp(jar.get(OTP_COOKIE)?.value);
  // ...
}
