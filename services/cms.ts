import "server-only";

import { dbConnect } from "@/lib/mongodb";
import { CmsPageModel, toDTO } from "@/lib/models";
import { mongoEnabled } from "@/lib/env";
import { cmsFixtures } from "@/lib/data/cms-fixtures";
import type { CmsPage } from "@/types";

/** Fetch an editable CMS page by key, falling back to default content. */
export async function getCmsPage(key: string): Promise<CmsPage | null> {
  if (!mongoEnabled) return cmsFixtures[key] ?? null;
  try {
    await dbConnect();
    const doc = await CmsPageModel.findOne({ key }).lean();
    return toDTO<CmsPage>(doc) ?? cmsFixtures[key] ?? null;
  } catch {
    return cmsFixtures[key] ?? null;
  }
}
