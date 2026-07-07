import { NextResponse } from "next/server";
import { z } from "zod";

import { mongoEnabled } from "@/lib/env";
import { requireAdminApi } from "@/lib/admin/session";
import { getSiteSettings, setMaintenanceMode } from "@/services/settings";
import { revalidateStore } from "@/lib/revalidate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Read the current site settings (admin only). */
export async function GET() {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ ok: true, settings: await getSiteSettings() });
}

const patchSchema = z.object({
  maintenanceMode: z.boolean(),
  maintenanceMessage: z.string().trim().max(300).optional(),
});

/**
 * Emergency freeze switch - toggle maintenance mode on/off (admin only).
 * When flipped, the whole storefront is revalidated so the change is immediate.
 */
export async function PATCH(req: Request) {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!mongoEnabled) {
    return NextResponse.json(
      { error: "The freeze switch needs the database. It isn't available in demo mode." },
      { status: 503 },
    );
  }

  let input;
  try {
    input = patchSchema.parse(await req.json());
  } catch (err) {
    const message =
      err instanceof z.ZodError ? err.issues[0]?.message : "Invalid request";
    return NextResponse.json({ error: message ?? "Invalid request" }, { status: 400 });
  }

  try {
    const settings = await setMaintenanceMode({
      maintenanceMode: input.maintenanceMode,
      maintenanceMessage: input.maintenanceMessage,
      updatedByName: session.name,
    });
    // Take effect immediately across the storefront.
    revalidateStore();
    return NextResponse.json({ ok: true, settings });
  } catch (err) {
    console.error("[admin/settings] update failed:", err);
    return NextResponse.json({ error: "Could not update site status" }, { status: 500 });
  }
}
