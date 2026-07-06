import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, DB_ID, ID, Query } from "@/lib/appwrite/server";
import { verifyFirebaseIdToken } from "@/lib/firebase/admin";
import { appwriteServerEnabled, firebaseAdminEnabled, MOCK_OTP_CODE } from "@/lib/env";
import { COLLECTIONS } from "@/lib/constants";
import { mobileSchema } from "@/lib/validations";
import { toE164India } from "@/lib/utils";

export const runtime = "nodejs";

const bodySchema = z.union([
  z.object({ idToken: z.string().min(10) }),
  z.object({ phone: mobileSchema, code: z.string().length(6) }),
]);

/**
 * Auth bridge: proves ownership of a phone number (via Firebase, or dev-mock),
 * then mints an Appwrite Custom Token the client exchanges for a session.
 */
export async function POST(req: Request) {
  if (!appwriteServerEnabled) {
    return NextResponse.json(
      { error: "Login is unavailable — Appwrite is not configured on the server." },
      { status: 503 },
    );
  }

  let parsed: z.infer<typeof bodySchema>;
  try {
    parsed = bodySchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  // 1) Establish the verified phone number.
  let phone: string;
  if ("idToken" in parsed) {
    try {
      const result = await verifyFirebaseIdToken(parsed.idToken);
      if (!result) {
        return NextResponse.json({ error: "Firebase is not configured" }, { status: 503 });
      }
      phone = result.phone;
    } catch {
      return NextResponse.json({ error: "Could not verify the code" }, { status: 401 });
    }
  } else {
    // Dev-mock path is only allowed when Firebase Admin is NOT configured.
    if (firebaseAdminEnabled) {
      return NextResponse.json({ error: "OTP verification required" }, { status: 401 });
    }
    if (parsed.code !== MOCK_OTP_CODE) {
      return NextResponse.json({ error: "Incorrect code" }, { status: 401 });
    }
    phone = toE164India(parsed.phone);
  }

  // 2) Find or create the Appwrite auth user for this phone.
  try {
    const { users, databases } = createAdminClient();

    let userId: string | null = null;
    try {
      const existing = await users.list([Query.equal("phone", phone), Query.limit(1)]);
      if (existing.total > 0) userId = existing.users[0].$id;
    } catch {
      // Query.equal on phone may be unsupported on some tiers; fall through to create.
    }

    if (!userId) {
      const created = await users.create(ID.unique(), undefined, phone);
      userId = created.$id;
    }

    // 3) Upsert the profile document (permission-scoped to the user).
    await ensureUserProfile(databases, userId, phone);

    // 4) Mint a custom token (default expiry) for the client to create a session.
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
  phone: string,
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
        { appwriteId: userId, phone, role: "customer" },
        [
          Permission.read(Role.user(userId)),
          Permission.update(Role.user(userId)),
        ],
      )
      .catch((e) => console.error("[auth/session] profile upsert:", e));
  }
}
