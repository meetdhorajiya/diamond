import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { isDev, useMockOtp } from "@/lib/env";
import { sendOtpEmail } from "@/lib/email";
import {
  OTP_TTL_MS,
  OTP_RESEND_COOLDOWN_MS,
  generateOtp,
  hashOtp,
  signOtp,
  readOtp,
} from "@/lib/otp";

export const runtime = "nodejs";

const ADMIN_OTP_COOKIE = "demo_admin_otp";
const schema = z.object({ email: z.string().trim().toLowerCase().email() });

/** Request an OTP for /admin/login. */
export async function POST(req: Request) {
  let email: string;
  try {
    ({ email } = schema.parse(await req.json()));
  } catch {
    return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  }

  const jar = await cookies();
  const existing = readOtp(jar.get(ADMIN_OTP_COOKIE)?.value);
  if (existing && Date.now() - existing.issued < OTP_RESEND_COOLDOWN_MS) {
    return NextResponse.json(
      { error: "Please wait a few seconds before requesting another code." },
      { status: 429 },
    );
  }

  const mock = useMockOtp;
  const code = generateOtp(mock, email);
  const now = Date.now();
  const cookieValue = signOtp({
    email,
    hash: hashOtp(email, code),
    exp: now + OTP_TTL_MS,
    attempts: 0,
    issued: now,
  });

  if (!mock) {
    const sent = await sendOtpEmail(email, code);
    if (!sent) {
      return NextResponse.json(
        { error: "We couldn't send the email right now. Please try again." },
        { status: 502 },
      );
    }
  }

  jar.set(ADMIN_OTP_COOKIE, cookieValue, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: OTP_TTL_MS / 1000,
  });

  return NextResponse.json({ ok: true, mock, ...(mock && isDev ? { mockCode: code } : {}) });
}
