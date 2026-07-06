import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { createAdminClient, DB_ID, ID, Query } from "@/lib/appwrite/server";
import { appwriteServerEnabled } from "@/lib/env";
import { COLLECTIONS } from "@/lib/constants";
import { OTP_COOKIE, MAX_OTP_ATTEMPTS, readOtp, signOtp, verifyOtpCode } from "@/lib/otp";

export const runtime = "nodejs";

const schema = z.object({
  email: z.string().trim().toLowerCase().email(),
  code: z.string().trim().regex(/^\d{6}$/),
});

/**
 * Verify the emailed OTP, then find/create the Appwrite user and mint a
 * Custom Token the client exchanges for a session. Appwrite permissions
 * secure all data thereafter.
 */
export async function POST(req: Request) {
  if (!appwriteServerEnabled) {
    return NextResponse.json(
      { error: "Login is unavailable — Appwrite is not configured on the server." },
      { status: 503 },
    );
  }

  let email: string, code: string;
  try {
    ({ email, code } = schema.parse(await req.json()));
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const jar = await cookies();
  const payload = readOtp(jar.get(OTP_COOKIE)?.value);
  if (!payload || payload.email !== email) {
    return NextResponse.json({ error: "Please request a new code." }, { status: 401 });
  }
  if (Date.now() > payload.exp) {
    jar.delete(OTP_COOKIE);
    return NextResponse.json({ error: "This code has expired. Request a new one." }, { status: 401 });
  }
  if (payload.attempts >= MAX_OTP_ATTEMPTS) {
    jar.delete(OTP_COOKIE);
    return NextResponse.json(
      { error: "Too many attempts. Please request a new code." },
      { status: 429 },
    );
  }

  if (!verifyOtpCode(email, code, payload.hash)) {
    // Re-issue the cookie with an incremented attempt counter.
    jar.set(OTP_COOKIE, signOtp({ ...payload, attempts: payload.attempts + 1 }), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: Math.max(1, Math.floor((payload.exp - Date.now()) / 1000)),
    });
    return NextResponse.json({ error: "Incorrect code. Please try again." }, { status: 401 });
  }

  // Success — consume the OTP.
  jar.delete(OTP_COOKIE);

  try {
    const { users, databases } = createAdminClient();

    let userId: string | null = null;
    try {
      const existing = await users.list([Query.equal("email", email), Query.limit(1)]);
      if (existing.total > 0) userId = existing.users[0].$id;
    } catch {
      /* fall through to create */
    }

    if (!userId) {
      const created = await users.create(ID.unique(), email);
      userId = created.$id;
    }
    // Mark the email verified (we just proved ownership).
    await users.updateEmailVerification(userId, true).catch(() => {});

    await ensureUserProfile(databases, userId, email);

    const token = await users.createToken(userId);
    return NextResponse.json({ userId, secret: token.secret });
  } catch (err) {
    console.error("[auth/session] bridge error:", err);
    return NextResponse.json({ error: "Login failed. Please try again." }, { status: 500 });
  }
}

async function ensureUserProfile(
  databases: ReturnType<typeof createAdminClient>["databases"],
  userId: string,
  email: string,
) {
  try {
    await databases.getDocument(DB_ID, COLLECTIONS.users, userId);
  } catch {
    const { Permission, Role } = await import("node-appwrite");
    await databases
      .createDocument(
        DB_ID,
        COLLECTIONS.users,
        userId,
        { appwriteId: userId, email, role: "customer" },
        [Permission.read(Role.user(userId)), Permission.update(Role.user(userId))],
      )
      .catch((e) => console.error("[auth/session] profile upsert:", e));
  }
}
