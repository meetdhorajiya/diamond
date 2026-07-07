import { NextResponse } from "next/server";
import { z } from "zod";

import { dbConnect } from "@/lib/mongodb";
import { BannerModel, toDTO } from "@/models";
import { mongoEnabled } from "@/lib/env";
import { requireAdminApi } from "@/lib/admin/session";
import { revalidateBanners } from "@/lib/revalidate";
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

/** Update a banner - used for active toggle, order, and edits (admin only). */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!mongoEnabled) {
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
    await dbConnect();
    const doc = await BannerModel.findByIdAndUpdate(id, input, { new: true }).lean();
    if (!doc) {
      return NextResponse.json({ error: "Banner not found" }, { status: 404 });
    }
    revalidateBanners();
    return NextResponse.json({ ok: true, banner: toDTO<Banner>(doc) });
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

  if (!mongoEnabled) {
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
    await dbConnect();
    await BannerModel.findByIdAndDelete(id);
    revalidateBanners();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/banners] delete failed:", err);
    return NextResponse.json({ error: "Could not delete banner" }, { status: 500 });
  }
}
