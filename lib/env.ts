/**
 * Environment loader with strict dev (local) vs prod (Vercel) separation.
 *
 * ENV_VAR = "dev" | "prod" (defaults to "dev")
 *   - dev:  local disk storage (/public/uploads) or Cloudinary if configured,
 *           local disk JSON store (.local-data/) or MongoDB if MONGODB_URI is set,
 *           mock OTP (000000 / demo codes).
 *   - prod: Vercel hosting with MongoDB, Cloudinary object storage, and Resend email.
 */

function bool(...vals: (string | undefined)[]): boolean {
  return vals.every((v) => typeof v === "string" && v.trim().length > 0);
}

function nonEmpty(val: string | undefined, fallback: string): string {
  return typeof val === "string" && val.trim().length > 0 ? val.trim() : fallback;
}

export type AppEnvMode = "dev" | "prod";

const rawEnvVar = nonEmpty(process.env.ENV_VAR, "dev").toLowerCase();
export const ENV_VAR: AppEnvMode = rawEnvVar === "prod" ? "prod" : "dev";
export const isProd = ENV_VAR === "prod";
export const isDev = ENV_VAR === "dev";

// ---- Public (client-safe) ---------------------------------------------------
export const publicEnv = {
  envVar: ENV_VAR,
};

export const MOCK_OTP_CODE = "000000";

// ---- Server-only ------------------------------------------------------------
export const serverEnv = {
  envVar: ENV_VAR,
  mongoUri: (process.env.MONGODB_URI ?? "")
    .trim()
    .replace(/^MONGODB_URI\s*=\s*/i, "")
    .replace(/^["']|["']$/g, ""),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME ?? "",
    apiKey: process.env.CLOUDINARY_API_KEY ?? "",
    apiSecret: process.env.CLOUDINARY_API_SECRET ?? "",
    folder: nonEmpty(process.env.CLOUDINARY_FOLDER, "diamond"),
  },
  resend: {
    apiKey: process.env.RESEND_API_KEY ?? "",
    from: nonEmpty(process.env.EMAIL_FROM, "Eva <onboarding@resend.dev>"),
  },
  otpSecret: nonEmpty(process.env.AUTH_OTP_SECRET, "dev-insecure-otp-secret-change-me"),
  sessionSecret: nonEmpty(process.env.SESSION_SECRET, "dev-insecure-session-secret-change-me"),
  adminSessionSecret: nonEmpty(process.env.ADMIN_SESSION_SECRET, "dev-insecure-admin-secret-change-me"),
};

/** MongoDB is enabled when MONGODB_URI is configured. */
export const mongoEnabled = bool(serverEnv.mongoUri);

/** Cloudinary object storage is enabled when cloud name, API key, and API secret are set. */
export const cloudinaryEnabled = bool(
  serverEnv.cloudinary.cloudName,
  serverEnv.cloudinary.apiKey,
  serverEnv.cloudinary.apiSecret,
);

/** In prod, Cloudinary is required; in dev, local disk (/public/uploads) is available as fallback. */
export const storageEnabled = isDev || cloudinaryEnabled;

export const emailEnabled = bool(serverEnv.resend.apiKey);

/** True when the OTP flow should use the mock code (in dev, or when Resend is unconfigured). */
export const useMockOtp = isDev || !emailEnabled;

/** Human-readable integration status. */
export function integrationStatus() {
  return {
    env: ENV_VAR,
    database: mongoEnabled ? "mongodb" : isDev ? "local-disk" : "unconfigured",
    storage: cloudinaryEnabled ? "cloudinary" : isDev ? "local-disk" : "disabled",
    email: emailEnabled && isProd ? "resend" : "mock",
    payments: "dummy",
  };
}
