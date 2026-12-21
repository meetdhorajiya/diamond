import { NextResponse } from "next/server";
// Temporarily disabled while using password login for client@eva.com
// import { cookies } from "next/headers";
// import { z } from "zod";
// import { useMockOtp } from "@/lib/env";
// import { sendOtpEmail } from "@/lib/email";
// import {
//   OTP_COOKIE,
//   OTP_TTL_MS,
//   OTP_RESEND_COOLDOWN_MS,
//   generateOtp,
//   hashOtp,
//   isAllowedCustomerEmail,
//   signOtp,
//   readOtp,
// } from "@/lib/otp";

export const runtime = "nodejs";

// const schema = z.object({ email: z.string().trim().toLowerCase().email() });

/** Temporarily disabled: OTP login is commented out in favor of password login. */
export async function POST() {
  return NextResponse.json(
    { error: "OTP login is temporarily disabled. Please sign in with your password." },
    { status: 410 },
  );

  // let email: string;
  // try {
  //   ({ email } = schema.parse(await req.json()));
  // } catch {
  //   return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  // }
  //
  // if (!isAllowedCustomerEmail(email)) {
  //   return NextResponse.json(
  //     { error: "Login is currently restricted to evaexport.tech@gmail.com." },
  //     { status: 403 },
  //   );
  // }
  //
  // const jar = await cookies();
  // const existing = readOtp(jar.get(OTP_COOKIE)?.value);
  // if (existing && Date.now() - existing.issued < OTP_RESEND_COOLDOWN_MS) {
  //   return NextResponse.json(
  //     { error: "Please wait a few seconds before requesting another code." },
  //     { status: 429 },
  //   );
  // }
  //
  // const mock = useMockOtp;
  // const code = generateOtp(mock);
  // const now = Date.now();
  // const cookieValue = signOtp({
  //   email,
  //   hash: hashOtp(email, code),
  //   exp: now + OTP_TTL_MS,
  //   attempts: 0,
  //   issued: now,
  // });
  //
  // if (!mock) {
  //   const sent = await sendOtpEmail(email, code);
  //   if (!sent) {
  //     return NextResponse.json(
  //       { error: "We couldn't send the email right now. Please try again." },
  //       { status: 502 },
  //     );
  //   }
  // }
  //
  // jar.set(OTP_COOKIE, cookieValue, {
  //   httpOnly: true,
  //   secure: process.env.NODE_ENV === "production",
  //   sameSite: "lax",
  //   path: "/",
  //   maxAge: OTP_TTL_MS / 1000,
  // });
  //
  // return NextResponse.json({ ok: true, mock, ...(mock ? { mockCode: code } : {}) });
}
