import { NextResponse } from "next/server";
import { z } from "zod";

import { dbConnect } from "@/lib/mongodb";
import { CmsPageModel, toDTO } from "@/models";
import { mongoEnabled } from "@/lib/env";
import { requireAdminApi } from "@/lib/admin/session";
import { revalidateCmsPage } from "@/lib/revalidate";
import type { CmsPage } from "@/types";

export const runtime = "nodejs";

const CMS_KEYS = ["about", "contact", "privacy", "terms", "refund", "shipping"] as const;

const bodySchema = z.object({
  key: z.enum(CMS_KEYS),
  title: z.string().trim().min(1, "Title is required").max(120),
  content: z.string().trim().min(1, "Content is required").max(20000),
});

/** Upsert a CMS page (admin only). */
export async function PUT(req: Request) {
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
    input = bodySchema.parse(await req.json());
  } catch (err) {
    const message =
      err instanceof z.ZodError ? err.issues[0]?.message : "Invalid page content";
    return NextResponse.json({ error: message ?? "Invalid page content" }, { status: 400 });
  }

  try {
    await dbConnect();

    const doc = await CmsPageModel.findOneAndUpdate(
      { key: input.key },
      { key: input.key, title: input.title, content: input.content },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    ).lean();

    revalidateCmsPage(input.key);
    return NextResponse.json({ ok: true, page: toDTO<CmsPage>(doc) });
  } catch (err) {
    console.error("[admin/cms] upsert failed:", err);
    return NextResponse.json({ error: "Could not save page" }, { status: 500 });
  }
}
