import { Images } from "lucide-react";

import { dbConnect } from "@/lib/mongodb";
import { BannerModel, toDTOs } from "@/lib/models";
import { mongoEnabled } from "@/lib/env";
import { bannerFixtures } from "@/lib/data/fixtures";
import { Badge } from "@/components/ui/badge";
import type { Banner } from "@/types";
import { BannersManager } from "@/features/admin/banners-manager";

export const dynamic = "force-dynamic";

async function loadBanners(): Promise<{ banners: Banner[]; live: boolean }> {
  if (!mongoEnabled) {
    return { banners: [...bannerFixtures].sort((a, b) => a.order - b.order), live: false };
  }
  try {
    await dbConnect();
    const docs = await BannerModel.find().sort({ order: 1 }).limit(50).lean();
    return { banners: toDTOs<Banner>(docs), live: true };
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
        {!live && <Badge variant="muted">Demo data — database not configured</Badge>}
      </div>

      <BannersManager initialBanners={banners} live={live} />
    </div>
  );
}
