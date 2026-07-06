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

  if (!appwriteServerEnabled) {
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
    const { databases } = createAdminClient();

    const existing = await databases.listDocuments(DB_ID, COLLECTIONS.cmsPages, [
      Query.equal("key", input.key),
      Query.limit(1),
    ]);

    const data = { key: input.key, title: input.title, content: input.content };

    let page: CmsPage;
    if (existing.documents[0]) {
      page = (await databases.updateDocument(
        DB_ID,
        COLLECTIONS.cmsPages,
        existing.documents[0].$id,
        data,
      )) as unknown as CmsPage;
    } else {
      page = (await databases.createDocument(
        DB_ID,
        COLLECTIONS.cmsPages,
        ID.unique(),
        data,
        [Permission.read(Role.any())],
      )) as unknown as CmsPage;
    }

    return NextResponse.json({ ok: true, page });
  } catch (err) {
    console.error("[admin/cms] upsert failed:", err);
    return NextResponse.json({ error: "Could not save page" }, { status: 500 });
  }
}
