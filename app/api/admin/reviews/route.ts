import { NextResponse } from "next/server";

import { createAdminClient, DB_ID, Query } from "@/lib/appwrite/server";
import { appwriteServerEnabled } from "@/lib/env";
import { COLLECTIONS } from "@/lib/constants";
import { requireAdminApi } from "@/lib/admin/session";
import { reviewFixtures, productFixtures } from "@/lib/data/fixtures";
import type { Product, Review } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export interface AdminReviewRow extends Review {
  productName: string;
  productSlug: string;
}

/** List all reviews across the store for moderation (admin only). */
export async function GET() {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!appwriteServerEnabled) {
    const nameById = new Map(productFixtures.map((p) => [p.$id, p]));
    const rows: AdminReviewRow[] = reviewFixtures
      .slice()
      .sort((a, b) => b.$createdAt.localeCompare(a.$createdAt))
      .map((r) => {
        const product = nameById.get(r.productId);
        return {
          ...r,
          productName: product?.name ?? "Unknown product",
          productSlug: product?.slug ?? "",
        };
      });
    return NextResponse.json({ reviews: rows, live: false });
  }

  try {
    const { databases } = createAdminClient();
    const res = await databases.listDocuments(DB_ID, COLLECTIONS.reviews, [
      Query.orderDesc("$createdAt"),
      Query.limit(200),
    ]);
    const reviews = res.documents as unknown as Review[];

    // Hydrate product name/slug for each distinct product id.
    const ids = [...new Set(reviews.map((r) => r.productId))];
    const products = new Map<string, Product>();
    await Promise.all(
      ids.map(async (id) => {
        try {
          const doc = await databases.getDocument(DB_ID, COLLECTIONS.products, id);
          products.set(id, doc as unknown as Product);
        } catch {
          // product may have been deleted — leave unmapped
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

    return NextResponse.json({ reviews: rows, live: true });
  } catch (err) {
    console.error("[admin/reviews] list failed:", err);
    return NextResponse.json({ error: "Could not load reviews" }, { status: 500 });
  }
}
