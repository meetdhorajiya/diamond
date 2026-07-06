import { NextResponse } from "next/server";

import { dbConnect } from "@/lib/mongodb";
import { ProductModel, ReviewModel, toDTOs } from "@/lib/models";
import { mongoEnabled } from "@/lib/env";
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

  if (!mongoEnabled) {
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
    await dbConnect();
    const reviewDocs = await ReviewModel.find().sort({ createdAt: -1 }).limit(200).lean();
    const reviews = toDTOs<Review>(reviewDocs);

    // Hydrate product name/slug for each distinct product id.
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

    return NextResponse.json({ reviews: rows, live: true });
  } catch (err) {
    console.error("[admin/reviews] list failed:", err);
    return NextResponse.json({ error: "Could not load reviews" }, { status: 500 });
  }
}
