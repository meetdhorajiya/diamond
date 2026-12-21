import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { dbConnect } from "@/lib/mongodb";
import { AdminUserModel, toDTO } from "@/models";
import { isDev, mongoEnabled } from "@/lib/env";
import { createAdminToken, setAdminCookie } from "@/lib/admin/session";
import {
  MAX_OTP_ATTEMPTS,
  getDevDemoUser,
  readOtp,
  signOtp,
  verifyOtpCode,
} from "@/lib/otp";
import type { AdminUser } from "@/types";

export const runtime = "nodejs";

const ADMIN_OTP_COOKIE = "demo_admin_otp";

const schema = z.object({
  email: z.string().trim().toLowerCase().email(),
  code: z.string().trim().regex(/^\d{6}$/),
});

/** Verify an admin OTP from /admin/login and issue the admin session cookie. */
export async function POST(req: Request) {
  if (!mongoEnabled && !isDev) {
    return NextResponse.json(
      { error: "Admin login is unavailable - the database is not configured." },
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
  const payload = readOtp(jar.get(ADMIN_OTP_COOKIE)?.value);
  if (!payload || payload.email !== email) {
    return NextResponse.json({ error: "Please request a new code." }, { status: 401 });
  }
  if (Date.now() > payload.exp) {
    jar.delete(ADMIN_OTP_COOKIE);
    return NextResponse.json({ error: "This code has expired. Request a new one." }, { status: 401 });
  }
  if (payload.attempts >= MAX_OTP_ATTEMPTS) {
    jar.delete(ADMIN_OTP_COOKIE);
    return NextResponse.json(
      { error: "Too many attempts. Please request a new code." },
      { status: 429 },
    );
  }

  if (!verifyOtpCode(email, code, payload.hash)) {
    jar.set(ADMIN_OTP_COOKIE, signOtp({ ...payload, attempts: payload.attempts + 1 }), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: Math.max(1, Math.floor((payload.exp - Date.now()) / 1000)),
    });
    return NextResponse.json({ error: "Incorrect code. Please try again." }, { status: 401 });
  }

  jar.delete(ADMIN_OTP_COOKIE);

  const demoUser = isDev ? getDevDemoUser(email) : null;
  if (!mongoEnabled) {
    if (demoUser?.role !== "admin") {
      return NextResponse.json({ error: "Admin account not found." }, { status: 401 });
    }
    await setAdminCookie(
      createAdminToken({
        id: demoUser.id,
        email,
        name: demoUser.name,
        role: "admin",
      }),
    );
    return NextResponse.json({ ok: true, admin: { name: demoUser.name, role: "admin" } });
  }

  try {
    await dbConnect();
    const admin = toDTO<AdminUser>(
      await AdminUserModel.findOne({ email }).select("email name role").lean(),
    );
    if (!admin && demoUser?.role === "admin") {
      await setAdminCookie(
        createAdminToken({
          id: demoUser.id,
          email,
          name: demoUser.name,
          role: "admin",
        }),
      );
      return NextResponse.json({ ok: true, admin: { name: demoUser.name, role: "admin" } });
    }
    if (!admin) {
      return NextResponse.json({ error: "Admin account not found." }, { status: 401 });
    }

    await setAdminCookie(
      createAdminToken({
        id: admin.$id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
      }),
    );
    return NextResponse.json({ ok: true, admin: { name: admin.name, role: admin.role } });
  } catch (err) {
    console.error("[admin/auth/otp/verify] error:", err);
    return NextResponse.json({ error: "Login failed. Please try again." }, { status: 500 });
  }
}
