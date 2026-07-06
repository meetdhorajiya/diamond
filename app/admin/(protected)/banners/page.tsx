import { Images } from "lucide-react";

import { createAdminClient, DB_ID, Query } from "@/lib/appwrite/server";
import { appwriteServerEnabled } from "@/lib/env";
import { COLLECTIONS } from "@/lib/constants";
import { bannerFixtures } from "@/lib/data/fixtures";
import { Badge } from "@/components/ui/badge";
import type { Banner } from "@/types";
import { BannersManager } from "@/features/admin/banners-manager";

export const dynamic = "force-dynamic";

async function loadBanners(): Promise<{ banners: Banner[]; live: boolean }> {
  if (!appwriteServerEnabled) {
    return { banners: [...bannerFixtures].sort((a, b) => a.order - b.order), live: false };
  }
  try {
    const { databases } = createAdminClient();
    const res = await databases.listDocuments(DB_ID, COLLECTIONS.banners, [
      Query.orderAsc("order"),
      Query.limit(50),
    ]);
    return { banners: res.documents as unknown as Banner[], live: true };
  } catch {
    return { banners: [...bannerFixtures].sort((a, b) => a.order - b.order), live: false };
  }
}

export default async function AdminBannersPage() {
  const { banners, live } = await loadBanners();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-serif text-3xl font-semibold">
            <Images className="size-7 text-primary" aria-hidden="true" />
            Homepage Banners
          </h1>
          <p className="mt-1 text-base text-muted-foreground">
            These large images show at the top of your homepage. Add, edit, or hide
            them here.
          </p>
        </div>
        {!live && <Badge variant="muted">Demo data — Appwrite not configured</Badge>}
      </div>

      <BannersManager initialBanners={banners} live={live} />
    </div>
  );
}
