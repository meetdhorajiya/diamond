/**
 * Environment loader with graceful degradation.
 *
 * Every integration is optional at boot. Feature code checks the `*Enabled`
 * flags so the app runs in a dev/mock mode when keys are missing:
 *   - No Firebase keys  -> mock OTP (code "000000")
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
  firebase: {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "",
  },
  razorpayKeyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? "",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
};

export const appwritePublicEnabled = bool(
  publicEnv.appwriteProjectId,
  publicEnv.appwriteEndpoint,
);
export const firebaseEnabled = bool(
  publicEnv.firebase.apiKey,
  publicEnv.firebase.authDomain,
  publicEnv.firebase.projectId,
);
export const razorpayPublicEnabled = bool(publicEnv.razorpayKeyId);

/** True when we should use the mock OTP flow (Firebase not configured). */
export const useMockOtp = !firebaseEnabled;
export const MOCK_OTP_CODE = "000000";

// ---- Server-only ------------------------------------------------------------
// Guard: never read these from a client component.
export const serverEnv = {
  appwriteApiKey: process.env.APPWRITE_API_KEY ?? "",
  firebaseAdmin: {
    projectId: process.env.FIREBASE_ADMIN_PROJECT_ID ?? "",
    clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL ?? "",
    // Support the common escaped-newline form used in Vercel env vars.
    privateKey: (process.env.FIREBASE_ADMIN_PRIVATE_KEY ?? "").replace(/\\n/g, "\n"),
  },
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET ?? "",
  adminSessionSecret: process.env.ADMIN_SESSION_SECRET ?? "dev-insecure-admin-secret-change-me",
};

export const appwriteServerEnabled = bool(serverEnv.appwriteApiKey) && appwritePublicEnabled;
export const firebaseAdminEnabled = bool(
  serverEnv.firebaseAdmin.projectId,
  serverEnv.firebaseAdmin.clientEmail,
  serverEnv.firebaseAdmin.privateKey,
);
export const razorpayEnabled = bool(publicEnv.razorpayKeyId, serverEnv.razorpayKeySecret);

/** Human-readable integration status, logged once at server boot. */
export function integrationStatus() {
  return {
    appwrite: appwriteServerEnabled ? "live" : appwritePublicEnabled ? "public-only" : "mock",
    firebase: firebaseAdminEnabled ? "live" : firebaseEnabled ? "client-only" : "mock",
    razorpay: razorpayEnabled ? "live" : "disabled",
  };
}
