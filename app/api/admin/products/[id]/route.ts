import { NextResponse } from "next/server";

import { requireAdminApi } from "@/lib/admin/session";
import { createAdminClient, DB_ID } from "@/lib/appwrite/server";
import { COLLECTIONS } from "@/lib/constants";
import { productSchema } from "@/lib/validations";
import { slugify } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Update an existing product. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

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

    let categorySlug = "";
    try {
      const cat = await databases.getDocument(DB_ID, COLLECTIONS.categories, data.categoryId);
      categorySlug = (cat as unknown as { slug?: string }).slug ?? "";
    } catch {
      categorySlug = "";
    }

    const doc = await databases.updateDocument(DB_ID, COLLECTIONS.products, id, {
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
      status: data.status,
    });

    return NextResponse.json({ product: doc });
  } catch (err) {
    console.error("[admin/products] update failed", err);
    return NextResponse.json({ error: "Could not update product" }, { status: 500 });
  }
}

/** Delete a product. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const { databases } = createAdminClient();
    await databases.deleteDocument(DB_ID, COLLECTIONS.products, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/products] delete failed", err);
    return NextResponse.json({ error: "Could not delete product" }, { status: 500 });
  }
}
