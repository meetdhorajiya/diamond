import "server-only";

import { Resend } from "resend";
import { serverEnv, emailEnabled } from "@/lib/env";
import { BRAND } from "@/lib/constants";

let client: Resend | null = null;

function getResend(): Resend | null {
  if (!emailEnabled) return null;
  if (!client) client = new Resend(serverEnv.resend.apiKey);
  return client;
}

/**
 * Send a transactional email via Resend.
 * Returns false when Resend is not configured (caller falls back to dev-mock).
 */
export async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<boolean> {
  const resend = getResend();
  if (!resend) return false;

  const { error } = await resend.emails.send({
    from: serverEnv.resend.from,
    to: params.to,
    subject: params.subject,
    html: params.html,
    text: params.text ?? params.subject,
  });

  if (error) {
    console.error("[email] Resend send failed:", error);
    return false;
  }
  return true;
}

/** Branded OTP email. */
export async function sendOtpEmail(to: string, code: string): Promise<boolean> {
  const html = `
  <div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#2B2420">
    <h1 style="color:#9C5B3B;font-size:28px;margin:0 0 4px">${BRAND.name}</h1>
    <p style="color:#6b6b6b;margin:0 0 24px;letter-spacing:2px;text-transform:uppercase;font-size:12px">${BRAND.tagline}</p>
    <p style="font-size:16px">Your one-time login code is:</p>
    <p style="font-size:40px;font-weight:700;letter-spacing:10px;color:#9C5B3B;margin:16px 0">${code}</p>
    <p style="font-size:15px;color:#6b6b6b">This code expires in 10 minutes. If you didn't request it, you can safely ignore this email.</p>
    <hr style="border:none;border-top:1px solid #e5ded2;margin:24px 0" />
    <p style="font-size:13px;color:#9a9a9a">© ${BRAND.name} · Developed by ${BRAND.developer}</p>
  </div>`;
  return sendEmail({
    to,
    subject: `${code} is your ${BRAND.name} login code`,
    html,
    text: `Your ${BRAND.name} login code is ${code}. It expires in 10 minutes.`,
  });
}
