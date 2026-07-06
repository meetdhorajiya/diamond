/**
 * Environment loader with graceful degradation.
 *
 * Every integration is optional at boot. Feature code checks the `*Enabled`
 * flags so the app runs in a dev/mock mode when keys are missing:
 *   - No Brevo keys     -> mock OTP (code "000000"), no email is sent
 *   - No Razorpay keys  -> checkout is disabled with a clear message
 *   - No Appwrite keys  -> data reads fall back to seed fixtures where possible
 */

function bool(...vals: (string | undefined)[]): boolean {
  return vals.every((v) => typeof v === "string" && v.trim().length > 0);
}

// ---- Public (client-safe) ---------------------------------------------------
export const publicEnv = {
  appwriteEndpoint: process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT ?? "https://cloud.appwrite.io/v1",
  appwriteProjectId: process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID ?? "",
  appwriteDatabaseId: process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID ?? "tebha",
  razorpayKeyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? "",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
};

export const appwritePublicEnabled = bool(publicEnv.appwriteProjectId, publicEnv.appwriteEndpoint);
export const razorpayPublicEnabled = bool(publicEnv.razorpayKeyId);

export const MOCK_OTP_CODE = "000000";

// ---- Server-only ------------------------------------------------------------
// Guard: never read these from a client component.
export const serverEnv = {
  appwriteApiKey: process.env.APPWRITE_API_KEY ?? "",
  brevo: {
    apiKey: process.env.BREVO_API_KEY ?? "",
    senderEmail: process.env.BREVO_SENDER_EMAIL ?? "no-reply@tebha.in",
    senderName: process.env.BREVO_SENDER_NAME ?? "Tebha",
  },
  otpSecret: process.env.AUTH_OTP_SECRET ?? "dev-insecure-otp-secret-change-me",
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET ?? "",
  adminSessionSecret: process.env.ADMIN_SESSION_SECRET ?? "dev-insecure-admin-secret-change-me",
};

export const appwriteServerEnabled = bool(serverEnv.appwriteApiKey) && appwritePublicEnabled;
export const brevoEnabled = bool(serverEnv.brevo.apiKey, serverEnv.brevo.senderEmail);
export const razorpayEnabled = bool(publicEnv.razorpayKeyId, serverEnv.razorpayKeySecret);

/** True when the OTP flow should use the mock code (Brevo not configured). */
export const useMockOtp = !brevoEnabled;

/** Human-readable integration status, logged once at server boot. */
export function integrationStatus() {
  return {
    appwrite: appwriteServerEnabled ? "live" : appwritePublicEnabled ? "public-only" : "mock",
    brevo: brevoEnabled ? "live" : "mock",
    razorpay: razorpayEnabled ? "live" : "disabled",
  };
}
