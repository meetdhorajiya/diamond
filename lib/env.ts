/**
 * Environment loader with graceful degradation.
 *
 * Every integration is optional at boot. Feature code checks the `*Enabled`
 * flags so the app runs in a dev/mock mode when keys are missing:
 *   - No Resend key     -> mock OTP (code "000000"), no email is sent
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
  resend: {
    apiKey: process.env.RESEND_API_KEY ?? "",
    // Resend accepts "Name <email>". onboarding@resend.dev works without a
    // verified domain (sends to the account owner's address in test mode).
    from: process.env.EMAIL_FROM ?? "Tebha <onboarding@resend.dev>",
  },
  otpSecret: process.env.AUTH_OTP_SECRET ?? "dev-insecure-otp-secret-change-me",
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET ?? "",
  adminSessionSecret: process.env.ADMIN_SESSION_SECRET ?? "dev-insecure-admin-secret-change-me",
};

export const appwriteServerEnabled = bool(serverEnv.appwriteApiKey) && appwritePublicEnabled;
export const emailEnabled = bool(serverEnv.resend.apiKey);
export const razorpayEnabled = bool(publicEnv.razorpayKeyId, serverEnv.razorpayKeySecret);

/** True when the OTP flow should use the mock code (email not configured). */
export const useMockOtp = !emailEnabled;

/** Human-readable integration status, logged once at server boot. */
export function integrationStatus() {
  return {
    appwrite: appwriteServerEnabled ? "live" : appwritePublicEnabled ? "public-only" : "mock",
    email: emailEnabled ? "live" : "mock",
    razorpay: razorpayEnabled ? "live" : "disabled",
  };
}
