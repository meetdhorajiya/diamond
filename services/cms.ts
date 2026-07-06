import "server-only";

import { createAdminClient, DB_ID, Query } from "@/lib/appwrite/server";
import { appwriteServerEnabled } from "@/lib/env";
import { COLLECTIONS } from "@/lib/constants";
import { cmsFixtures } from "@/lib/data/cms-fixtures";
import type { CmsPage } from "@/types";

/** Fetch an editable CMS page by key, falling back to default content. */
export async function getCmsPage(key: string): Promise<CmsPage | null> {
  if (!appwriteServerEnabled) return cmsFixtures[key] ?? null;
  try {
    const { databases } = createAdminClient();
    const res = await databases.listDocuments(DB_ID, COLLECTIONS.cmsPages, [
      Query.equal("key", key),
      Query.limit(1),
    ]);
    return (res.documents[0] as unknown as CmsPage) ?? cmsFixtures[key] ?? null;
  } catch {
    return cmsFixtures[key] ?? null;
  }
}
