import "server-only";

import crypto from "node:crypto";
import { MOCK_OTP_CODE, serverEnv } from "@/lib/env";

export const OTP_COOKIE = "eva_otp";
export const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const MAX_OTP_ATTEMPTS = 5;
/** Minimum gap between OTP requests for one email, to curb spam. */
export const OTP_RESEND_COOLDOWN_MS = 30 * 1000;

/**
 * Customer OTP login allowlist (until custom Resend domain is configured).
 */
export const ALLOWED_CUSTOMER_EMAILS = new Set(["evaexport.tech@gmail.com"]);

export function isAllowedCustomerEmail(email: string): boolean {
  return ALLOWED_CUSTOMER_EMAILS.has(email.trim().toLowerCase());
}

export interface OtpPayload {
  email: string;
  hash: string; // hash of the code (never the code itself)
  exp: number; // epoch ms
  attempts: number;
  issued: number; // epoch ms of issue
}

/** Generate a 6-digit numeric code (or the fixed mock code in dev). */
export function generateOtp(mock: boolean): string {
  if (mock) return MOCK_OTP_CODE;
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
}

/** One-way hash binding the code to the email. */
export function hashOtp(email: string, code: string): string {
  return crypto
    .createHmac("sha256", serverEnv.otpSecret)
    .update(`${email.toLowerCase()}:${code}`)
    .digest("hex");
}

function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

/** Sign an OTP payload into a tamper-proof cookie value. */
export function signOtp(payload: OtpPayload): string {
  const body = b64url(JSON.stringify(payload));
  const sig = crypto.createHmac("sha256", serverEnv.otpSecret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

/** Verify and parse an OTP cookie value; returns null when invalid/tampered. */
export function readOtp(cookieValue: string | undefined): OtpPayload | null {
  if (!cookieValue) return null;
  const [body, sig] = cookieValue.split(".");
  if (!body || !sig) return null;
  const expected = crypto
    .createHmac("sha256", serverEnv.otpSecret)
    .update(body)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString()) as OtpPayload;
  } catch {
    return null;
  }
}

/** Constant-time compare of a submitted code against the stored hash. */
export function verifyOtpCode(email: string, code: string, storedHash: string): boolean {
  const candidate = Buffer.from(hashOtp(email, code));
  const stored = Buffer.from(storedHash);
  return candidate.length === stored.length && crypto.timingSafeEqual(candidate, stored);
}
