import "server-only";

import bcrypt from "bcryptjs";
import { dbConnect } from "@/lib/mongodb";
import { AdminUserModel, toDTO } from "@/lib/models";
import { mongoEnabled } from "@/lib/env";
import type { AdminSession } from "@/lib/admin/session";
import type { AdminUser } from "@/types";

/**
 * Dev fallback admin — used only when Mongo is not configured so the CRM is
 * still reachable locally. In production, admins live in the `admin_users`
 * collection (seeded by scripts/seed.ts).
 */
const DEV_ADMIN = {
  id: "dev-admin",
  email: "admin@tebha.in",
  name: "Tebha Admin",
  role: "admin" as const,
  // bcrypt hash of "admin123"
  passwordHash: "$2b$10$MgZLjJ7gO8UF/wMjI20T8Of9CzFi8twcfy0dzKJY7iOYoNdvWSxFu",
};

/** Verify admin email + password; returns a session payload or null. */
export async function verifyAdminCredentials(
  email: string,
  password: string,
): Promise<Omit<AdminSession, "exp"> | null> {
  const normalized = email.trim().toLowerCase();

  if (!mongoEnabled) {
    if (normalized === DEV_ADMIN.email && (await bcrypt.compare(password, DEV_ADMIN.passwordHash))) {
      const { id, email: e, name, role } = DEV_ADMIN;
      return { id, email: e, name, role };
    }
    return null;
  }

  try {
    await dbConnect();
    const admin = toDTO<AdminUser>(
      await AdminUserModel.findOne({ email: normalized })
        .select("email name role passwordHash")
        .lean(),
    );
    if (!admin) return null;
    const ok = await bcrypt.compare(password, admin.passwordHash);
    if (!ok) return null;
    return { id: admin.$id, email: admin.email, name: admin.name, role: admin.role };
  } catch (err) {
    console.error("[admin-auth] verify error:", err);
    return null;
  }
}
