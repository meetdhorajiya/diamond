import { NextResponse } from "next/server";
import { z } from "zod";

import {
  createAdminClient,
  DB_ID,
  ID,
  Query,
  Permission,
  Role,
} from "@/lib/appwrite/server";
import { appwriteServerEnabled } from "@/lib/env";
import { COLLECTIONS } from "@/lib/constants";
import { requireAdminApi } from "@/lib/admin/session";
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

  if (!appwriteServerEnabled) {
    const banners = [...bannerFixtures].sort((a, b) => a.order - b.order);
    return NextResponse.json({ banners, live: false });
  }

  try {
    const { databases } = createAdminClient();
    const res = await databases.listDocuments(DB_ID, COLLECTIONS.banners, [
      Query.orderAsc("order"),
      Query.limit(50),
    ]);
    return NextResponse.json({
      banners: res.documents as unknown as Banner[],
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

  if (!appwriteServerEnabled) {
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
    const { databases } = createAdminClient();
    const banner = (await databases.createDocument(
      DB_ID,
      COLLECTIONS.banners,
      ID.unique(),
      {
        image: input.image,
        title: input.title,
        subtitle: input.subtitle || "",
        ctaLabel: input.ctaLabel || "",
        ctaLink: input.ctaLink || "",
        order: input.order,
        active: input.active,
      },
      [Permission.read(Role.any())],
    )) as unknown as Banner;

    return NextResponse.json({ ok: true, banner });
  } catch (err) {
    console.error("[admin/banners] create failed:", err);
    return NextResponse.json({ error: "Could not create banner" }, { status: 500 });
  }
}
