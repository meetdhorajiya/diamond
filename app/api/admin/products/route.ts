import { NextResponse } from "next/server";

import { requireAdminApi } from "@/lib/admin/session";
import { createAdminClient, DB_ID, ID, Query } from "@/lib/appwrite/server";
import { COLLECTIONS } from "@/lib/constants";
import { productSchema } from "@/lib/validations";
import { slugify } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** List all products for the admin table. */
export async function GET() {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { databases } = createAdminClient();
    const res = await databases.listDocuments(DB_ID, COLLECTIONS.products, [
      Query.orderDesc("$createdAt"),
      Query.limit(200),
    ]);
    return NextResponse.json({ products: res.documents });
  } catch (err) {
    console.error("[admin/products] list failed", err);
    return NextResponse.json({ error: "Could not load products" }, { status: 500 });
  }
}

/** Create a product. */
export async function POST(req: Request) {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid product", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const data = parsed.data;
  const images = Array.isArray((body as { images?: unknown }).images)
    ? ((body as { images: unknown[] }).images.filter((u) => typeof u === "string") as string[])
    : [];

  try {
    const { databases } = createAdminClient();

    // Resolve the category slug so catalog filters keep working.
    let categorySlug = "";
    try {
      const cat = await databases.getDocument(DB_ID, COLLECTIONS.categories, data.categoryId);
      categorySlug = (cat as unknown as { slug?: string }).slug ?? "";
    } catch {
      categorySlug = "";
    }

    const doc = await databases.createDocument(DB_ID, COLLECTIONS.products, ID.unique(), {
      name: data.name,
      slug: slugify(data.name),
      description: data.description,
      price: data.price,
      discountPrice: data.discountPrice ?? null,
      images: images.slice(0, 5),
      categoryId: data.categoryId,
      categorySlug,
      sku: data.sku,
      stock: data.stock,
      sizes: data.sizes,
      colors: data.colors,
      fabric: data.fabric,
      trending: data.trending,
      bestSeller: data.bestSeller,
      featured: data.featured,
      ratingAvg: 0,
      ratingCount: 0,
      status: data.status,
    });

    return NextResponse.json({ product: doc }, { status: 201 });
  } catch (err) {
    console.error("[admin/products] create failed", err);
    return NextResponse.json({ error: "Could not create product" }, { status: 500 });
  }
}
