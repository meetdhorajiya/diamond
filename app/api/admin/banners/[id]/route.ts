import { NextResponse } from "next/server";
import { z } from "zod";

import { createAdminClient, DB_ID } from "@/lib/appwrite/server";
import { appwriteServerEnabled } from "@/lib/env";
import { COLLECTIONS } from "@/lib/constants";
import { requireAdminApi } from "@/lib/admin/session";
import type { Banner } from "@/types";

export const runtime = "nodejs";

const patchSchema = z
  .object({
    image: z.string().trim().min(1).optional(),
    title: z.string().trim().min(1).max(120).optional(),
    subtitle: z.string().trim().max(200).optional(),
    ctaLabel: z.string().trim().max(60).optional(),
    ctaLink: z.string().trim().max(300).optional(),
    order: z.coerce.number().int().min(0).max(999).optional(),
    active: z.boolean().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" });

/** Update a banner — used for active toggle, order, and edits (admin only). */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!appwriteServerEnabled) {
    return NextResponse.json(
      { error: "Editing is not available in demo mode." },
      { status: 503 },
    );
  }

  const { id } = await params;
  if (!id) {
    return NextResponse.json({ error: "Missing banner id" }, { status: 400 });
  }

  let input;
  try {
    input = patchSchema.parse(await req.json());
  } catch (err) {
    const message =
      err instanceof z.ZodError ? err.issues[0]?.message : "Invalid update";
    return NextResponse.json({ error: message ?? "Invalid update" }, { status: 400 });
  }

  try {
    const { databases } = createAdminClient();
    const banner = (await databases.updateDocument(
      DB_ID,
      COLLECTIONS.banners,
      id,
      input,
    )) as unknown as Banner;
    return NextResponse.json({ ok: true, banner });
  } catch (err) {
    console.error("[admin/banners] update failed:", err);
    return NextResponse.json({ error: "Could not update banner" }, { status: 500 });
  }
}

/** Delete a banner (admin only). */
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!appwriteServerEnabled) {
    return NextResponse.json(
      { error: "Editing is not available in demo mode." },
      { status: 503 },
    );
  }

  const { id } = await params;
  if (!id) {
    return NextResponse.json({ error: "Missing banner id" }, { status: 400 });
  }

  try {
    const { databases } = createAdminClient();
    await databases.deleteDocument(DB_ID, COLLECTIONS.banners, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/banners] delete failed:", err);
    return NextResponse.json({ error: "Could not delete banner" }, { status: 500 });
  }
}
