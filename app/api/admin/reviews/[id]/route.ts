import { NextResponse } from "next/server";

import { createAdminClient, DB_ID, Query } from "@/lib/appwrite/server";
import { appwriteServerEnabled } from "@/lib/env";
import { COLLECTIONS } from "@/lib/constants";
import { requireAdminApi } from "@/lib/admin/session";
import type { Review } from "@/types";

export const runtime = "nodejs";

type Databases = ReturnType<typeof createAdminClient>["databases"];

/**
 * Recompute a product's ratingAvg / ratingCount from its remaining reviews.
 * Mirrors the logic in app/api/reviews/route.ts.
 */
async function recomputeRating(databases: Databases, productId: string): Promise<void> {
  const res = await databases.listDocuments(DB_ID, COLLECTIONS.reviews, [
    Query.equal("productId", productId),
    Query.limit(500),
  ]);
  const reviews = res.documents as unknown as Review[];
  const count = reviews.length;
  const avg = count ? reviews.reduce((s, r) => s + r.rating, 0) / count : 0;
  await databases
    .updateDocument(DB_ID, COLLECTIONS.products, productId, {
      ratingCount: count,
      ratingAvg: Math.round(avg * 10) / 10,
    })
    .catch((e) => console.error("[admin/reviews] rating recompute:", e));
}

/** Delete an inappropriate review, then recompute the product's rating. */
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!appwriteServerEnabled) {
    return NextResponse.json(
      { error: "Moderation is not available in demo mode." },
      { status: 503 },
    );
  }

  const { id } = await params;
  if (!id) {
    return NextResponse.json({ error: "Missing review id" }, { status: 400 });
  }

  try {
    const { databases } = createAdminClient();

    // Read the review first so we know which product to recompute.
    let productId: string | null = null;
    try {
      const doc = (await databases.getDocument(
        DB_ID,
        COLLECTIONS.reviews,
        id,
      )) as unknown as Review;
      productId = doc.productId;
    } catch {
      return NextResponse.json({ error: "Review not found" }, { status: 404 });
    }

    await databases.deleteDocument(DB_ID, COLLECTIONS.reviews, id);

    if (productId) {
      await recomputeRating(databases, productId);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/reviews] delete failed:", err);
    return NextResponse.json({ error: "Could not delete review" }, { status: 500 });
  }
}
