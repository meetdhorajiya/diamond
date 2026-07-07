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

/**
 * Storefront palette, mirrored from app/globals.css so emails match the web:
 * warm cream page, charcoal ink, terracotta primary, muted gold accents.
 */
const EMAIL = {
  bg: "#FAF6EF", // warm cream page
  card: "#FFFFFF",
  ink: "#2B2420", // charcoal
  clay: "#9C5B3B", // terracotta / primary
  gold: "#BE8C34", // muted gold accent
  muted: "#6B6259", // muted foreground
  faint: "#9A9284",
  border: "#E7DFD1",
  softBorder: "#EFE9DD",
} as const;

const FONT_STACK =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Roboto,Helvetica,Arial,sans-serif";

/**
 * Wrap body content in the branded, email-client-safe shell (table layout +
 * inline styles) so it renders consistently across Gmail, Outlook, and Apple
 * Mail while matching the storefront's look.
 */
function renderEmail({
  title,
  preview,
  bodyHtml,
}: {
  title: string;
  preview: string;
  bodyHtml: string;
}): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="light only" />
<meta name="supported-color-schemes" content="light" />
<title>${title}</title>
</head>
<body style="margin:0;padding:0;background:${EMAIL.bg};-webkit-text-size-adjust:100%;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${preview}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${EMAIL.bg};">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;width:100%;background:${EMAIL.card};border:1px solid ${EMAIL.border};border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background:${EMAIL.clay};padding:30px 32px;text-align:center;">
              <div style="font-family:'Georgia',${FONT_STACK};font-size:30px;font-weight:700;letter-spacing:1px;color:#FDF9F2;">${BRAND.name}</div>
              <div style="margin-top:6px;font-family:${FONT_STACK};font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#F0D9CC;">${BRAND.tagline}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:36px 32px 12px;font-family:${FONT_STACK};color:${EMAIL.ink};">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px 28px;border-top:1px solid ${EMAIL.softBorder};text-align:center;font-family:${FONT_STACK};">
              <div style="font-size:13px;color:${EMAIL.muted};">Need help? Reach us at <a href="mailto:${BRAND.supportEmail}" style="color:${EMAIL.clay};text-decoration:none;">${BRAND.supportEmail}</a></div>
              <div style="margin-top:10px;font-size:12px;color:${EMAIL.faint};">© ${BRAND.name} · ${BRAND.legalName}</div>
            </td>
          </tr>
        </table>
        <div style="max-width:520px;margin:16px auto 0;font-family:${FONT_STACK};font-size:11px;color:${EMAIL.faint};text-align:center;">
          You're receiving this because someone requested a login code for this email address.
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/** Branded OTP login email — styled to match the storefront. */
export async function sendOtpEmail(to: string, code: string): Promise<boolean> {
  const body = `
    <h1 style="margin:0 0 8px;font-size:22px;font-weight:700;color:${EMAIL.ink};">Your login code</h1>
    <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:${EMAIL.muted};">
      Use the one-time code below to sign in to your ${BRAND.name} account.
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
      <tr>
        <td align="center" style="background:${EMAIL.bg};border:1px solid ${EMAIL.border};border-radius:12px;padding:22px 16px;">
          <div style="font-family:'Courier New',monospace;font-size:38px;font-weight:700;letter-spacing:12px;color:${EMAIL.clay};">${code}</div>
        </td>
      </tr>
    </table>
    <p style="margin:24px 0 8px;font-size:14px;line-height:1.6;color:${EMAIL.muted};">
      This code expires in <strong style="color:${EMAIL.ink};">10 minutes</strong>. Please don't share it with anyone.
    </p>
    <p style="margin:0 0 4px;font-size:13px;line-height:1.6;color:${EMAIL.faint};">
      Didn't request this? You can safely ignore this email — no changes will be made to your account.
    </p>`;

  return sendEmail({
    to,
    subject: `${code} is your ${BRAND.name} login code`,
    html: renderEmail({
      title: `${BRAND.name} login code`,
      preview: `${code} is your ${BRAND.name} login code (expires in 10 minutes).`,
      bodyHtml: body,
    }),
    text: `Your ${BRAND.name} login code is ${code}. It expires in 10 minutes. If you didn't request it, you can safely ignore this email.`,
  });
}
