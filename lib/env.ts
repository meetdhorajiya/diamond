/**
 * Environment loader with strict dev (local) vs prod (AWS Amplify) separation.
 *
 * ENV_VAR = "dev" | "prod" (defaults to "dev")
 *   - dev:  local disk storage (/public/uploads), local disk JSON store
 *           (.local-data/) or local MongoDB if MONGODB_URI is set, mock OTP (000000).
 *   - prod: AWS Amplify SSR with AWS S3 storage, MongoDB, and Resend email.
 */

function bool(...vals: (string | undefined)[]): boolean {
  return vals.every((v) => typeof v === "string" && v.trim().length > 0);
}

export type AppEnvMode = "dev" | "prod";

const rawEnvVar = (process.env.ENV_VAR ?? "dev").trim().toLowerCase();
export const ENV_VAR: AppEnvMode = rawEnvVar === "prod" ? "prod" : "dev";
export const isProd = ENV_VAR === "prod";
export const isDev = ENV_VAR === "dev";

// ---- Public (client-safe) ---------------------------------------------------
export const publicEnv = {
  envVar: ENV_VAR,
  s3PublicUrl: process.env.NEXT_PUBLIC_S3_PUBLIC_URL ?? "",
};

export const MOCK_OTP_CODE = "000000";

// ---- Server-only ------------------------------------------------------------
export const serverEnv = {
  envVar: ENV_VAR,
  mongoUri: process.env.MONGODB_URI ?? "",
  aws: {
    bucket: process.env.AWS_S3_BUCKET ?? "",
    region: process.env.AWS_REGION ?? "ap-south-1",
    accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? "",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? "",
  },
  resend: {
    apiKey: process.env.RESEND_API_KEY ?? "",
    from: process.env.EMAIL_FROM ?? "Demo <onboarding@resend.dev>",
  },
  otpSecret: process.env.AUTH_OTP_SECRET ?? "dev-insecure-otp-secret-change-me",
  sessionSecret: process.env.SESSION_SECRET ?? "dev-insecure-session-secret-change-me",
  adminSessionSecret: process.env.ADMIN_SESSION_SECRET ?? "dev-insecure-admin-secret-change-me",
};

/** MongoDB is enabled when MONGODB_URI is configured. In dev without URI, local disk store/fixtures are used. */
export const mongoEnabled = bool(serverEnv.mongoUri);

/** In prod, S3 storage is enabled when AWS_S3_BUCKET is set. In dev, local disk (/public/uploads) is always enabled. */
export const s3StorageEnabled = isProd && bool(serverEnv.aws.bucket);
export const storageEnabled = isDev || s3StorageEnabled;

export const emailEnabled = isProd ? bool(serverEnv.resend.apiKey) : bool(serverEnv.resend.apiKey);

/** True when the OTP flow should use the mock code (in dev without Resend, or when email is unconfigured). */
export const useMockOtp = isDev || !emailEnabled;

/** Human-readable integration status. */
export function integrationStatus() {
  return {
    env: ENV_VAR,
    database: mongoEnabled ? "mongodb" : isDev ? "local-disk" : "fixtures",
    storage: isDev ? "local-disk" : s3StorageEnabled ? "aws-s3" : "disabled",
    email: emailEnabled && isProd ? "resend" : "mock",
    payments: "dummy",
  };
}
