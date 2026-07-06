import { Star } from "lucide-react";

import { dbConnect } from "@/lib/mongodb";
import { ProductModel, ReviewModel, toDTOs } from "@/lib/models";
import { mongoEnabled } from "@/lib/env";
import { reviewFixtures, productFixtures } from "@/lib/data/fixtures";
import { Badge } from "@/components/ui/badge";
import type { Product, Review } from "@/types";
import { ReviewsTable, type AdminReviewRow } from "@/features/admin/reviews-table";

export const dynamic = "force-dynamic";

function fixtureRows(): AdminReviewRow[] {
  const byId = new Map(productFixtures.map((p) => [p.$id, p]));
  return [...reviewFixtures]
    .sort((a, b) => b.$createdAt.localeCompare(a.$createdAt))
    .map((r) => {
      const product = byId.get(r.productId);
      return {
        ...r,
        productName: product?.name ?? "Unknown product",
        productSlug: product?.slug ?? "",
      };
    });
}

async function loadReviews(): Promise<{ rows: AdminReviewRow[]; live: boolean }> {
  if (!mongoEnabled) {
    return { rows: fixtureRows(), live: false };
  }

  try {
    await dbConnect();
    const reviewDocs = await ReviewModel.find().sort({ createdAt: -1 }).limit(200).lean();
    const reviews = toDTOs<Review>(reviewDocs);

    const ids = [...new Set(reviews.map((r) => r.productId))];
    const productDocs = await ProductModel.find({ _id: { $in: ids } })
      .select({ name: 1, slug: 1 })
      .lean();
    const products = new Map<string, Product>(
      toDTOs<Product>(productDocs).map((p) => [p.$id, p]),
    );

    const rows: AdminReviewRow[] = reviews.map((r) => {
      const product = products.get(r.productId);
      return {
        ...r,
        productName: product?.name ?? "Unknown product",
        productSlug: product?.slug ?? "",
      };
    });
    return { rows, live: true };
  } catch {
    return { rows: fixtureRows(), live: false };
  }
}

export default async function AdminReviewsPage() {
  const { rows, live } = await loadReviews();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-serif text-3xl font-semibold">
            <Star className="size-7 text-gold" aria-hidden="true" />
            Reviews
          </h1>
          <p className="mt-1 text-base text-muted-foreground">
            Read customer reviews and remove any that are inappropriate.
          </p>
        </div>
        {!live && <Badge variant="muted">Demo data — database not configured</Badge>}
      </div>

      <ReviewsTable initialReviews={rows} live={live} />
    </div>
  );
}
