import "server-only";

import { serverEnv, brevoEnabled } from "@/lib/env";
import { BRAND } from "@/lib/constants";

const BREVO_ENDPOINT = "https://api.brevo.com/v3/smtp/email";

/**
 * Send a transactional email via the Brevo REST API.
 * Returns false when Brevo is not configured (caller falls back to dev-mock).
 */
export async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<boolean> {
  if (!brevoEnabled) return false;

  const res = await fetch(BREVO_ENDPOINT, {
    method: "POST",
    headers: {
      "api-key": serverEnv.brevo.apiKey,
      "Content-Type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: { email: serverEnv.brevo.senderEmail, name: serverEnv.brevo.senderName },
      to: [{ email: params.to }],
      subject: params.subject,
      htmlContent: params.html,
      textContent: params.text ?? params.subject,
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error("[brevo] send failed:", res.status, detail);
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
