import { NextResponse } from "next/server";
import { z } from "zod";

import { dbConnect } from "@/lib/mongodb";
import { BannerModel, toDTO, toDTOs } from "@/models";
import { mongoEnabled } from "@/lib/env";
import { requireAdminApi } from "@/lib/admin/session";
import { revalidateBanners } from "@/lib/revalidate";
import { bannerFixtures } from "@/lib/data/fixtures";
import type { Banner } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const bannerBodySchema = z.object({
  image: z.string().trim().min(1, "An image is required"),
  title: z.string().trim().min(1, "Title is required").max(120),
  subtitle: z.string().trim().max(200).optional().or(z.literal("")),
  ctaLabel: z.string().trim().max(60).optional().or(z.literal("")),
  ctaLink: z.string().trim().max(300).optional().or(z.literal("")),
  order: z.coerce.number().int().min(0).max(999),
  active: z.boolean(),
});

/** List all homepage banners (admin only, active + inactive). */
export async function GET() {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!mongoEnabled) {
    const banners = [...bannerFixtures].sort((a, b) => a.order - b.order);
    return NextResponse.json({ banners, live: false });
  }

  try {
    await dbConnect();
    const docs = await BannerModel.find().sort({ order: 1 }).limit(50).lean();
    return NextResponse.json({
      banners: toDTOs<Banner>(docs),
      live: true,
    });
  } catch (err) {
    console.error("[admin/banners] list failed:", err);
    return NextResponse.json({ error: "Could not load banners" }, { status: 500 });
  }
}

/** Create a new homepage banner (admin only). */
export async function POST(req: Request) {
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

  let input;
  try {
    input = bannerBodySchema.parse(await req.json());
  } catch (err) {
    const message =
      err instanceof z.ZodError ? err.issues[0]?.message : "Invalid banner";
    return NextResponse.json({ error: message ?? "Invalid banner" }, { status: 400 });
  }

  try {
    await dbConnect();
    const created = await BannerModel.create({
      image: input.image,
      title: input.title,
      subtitle: input.subtitle || "",
      ctaLabel: input.ctaLabel || "",
      ctaLink: input.ctaLink || "",
      order: input.order,
      active: input.active,
    });

    const banner = toDTO<Banner>(created.toObject());
    revalidateBanners();
    return NextResponse.json({ ok: true, banner });
  } catch (err) {
    console.error("[admin/banners] create failed:", err);
    return NextResponse.json({ error: "Could not create banner" }, { status: 500 });
  }
}
