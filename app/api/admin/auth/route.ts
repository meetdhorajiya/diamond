import { NextResponse } from "next/server";
import { adminLoginSchema } from "@/lib/validations";
import { verifyAdminCredentials } from "@/services/admin-auth";
import { createAdminToken, setAdminCookie, clearAdminCookie } from "@/lib/admin/session";

export const runtime = "nodejs";

/** Admin login — email + password. */
export async function POST(req: Request) {
  let parsed;
  try {
    parsed = adminLoginSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 400 });
  }

  const admin = await verifyAdminCredentials(parsed.email, parsed.password);
  if (!admin) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  await setAdminCookie(createAdminToken(admin));
  return NextResponse.json({ ok: true, admin: { name: admin.name, role: admin.role } });
}

/** Admin logout. */
export async function DELETE() {
  await clearAdminCookie();
  return NextResponse.json({ ok: true });
}
