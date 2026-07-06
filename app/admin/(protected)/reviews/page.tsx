import { Star } from "lucide-react";

import { createAdminClient, DB_ID, Query } from "@/lib/appwrite/server";
import { appwriteServerEnabled } from "@/lib/env";
import { COLLECTIONS } from "@/lib/constants";
import { reviewFixtures, productFixtures } from "@/lib/data/fixtures";
import { Badge } from "@/components/ui/badge";
import type { Product, Review } from "@/types";
import { ReviewsTable, type AdminReviewRow } from "@/features/admin/reviews-table";

export const dynamic = "force-dynamic";

async function loadReviews(): Promise<{ rows: AdminReviewRow[]; live: boolean }> {
  if (!appwriteServerEnabled) {
    const byId = new Map(productFixtures.map((p) => [p.$id, p]));
    const rows: AdminReviewRow[] = [...reviewFixtures]
      .sort((a, b) => b.$createdAt.localeCompare(a.$createdAt))
      .map((r) => {
        const product = byId.get(r.productId);
        return {
          ...r,
          productName: product?.name ?? "Unknown product",
          productSlug: product?.slug ?? "",
        };
      });
    return { rows, live: false };
  }

  try {
    const { databases } = createAdminClient();
    const res = await databases.listDocuments(DB_ID, COLLECTIONS.reviews, [
      Query.orderDesc("$createdAt"),
      Query.limit(200),
    ]);
    const reviews = res.documents as unknown as Review[];

    const ids = [...new Set(reviews.map((r) => r.productId))];
    const products = new Map<string, Product>();
    await Promise.all(
      ids.map(async (id) => {
        try {
          const doc = await databases.getDocument(DB_ID, COLLECTIONS.products, id);
          products.set(id, doc as unknown as Product);
        } catch {
          // deleted product
        }
      }),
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
    const byId = new Map(productFixtures.map((p) => [p.$id, p]));
    const rows: AdminReviewRow[] = [...reviewFixtures]
      .sort((a, b) => b.$createdAt.localeCompare(a.$createdAt))
      .map((r) => {
        const product = byId.get(r.productId);
        return {
          ...r,
          productName: product?.name ?? "Unknown product",
          productSlug: product?.slug ?? "",
        };
      });
    return { rows, live: false };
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
        {!live && <Badge variant="muted">Demo data — Appwrite not configured</Badge>}
      </div>

      <ReviewsTable initialReviews={rows} live={live} />
    </div>
  );
}
