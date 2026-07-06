import { NextResponse } from "next/server";

import { requireAdminApi } from "@/lib/admin/session";
import { dbConnect } from "@/lib/mongodb";
import { CategoryModel, ProductModel, toDTO } from "@/lib/models";
import { mongoEnabled } from "@/lib/env";
import { productSchema } from "@/lib/validations";
import { slugify } from "@/lib/utils";
import type { Category, Product } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Update an existing product. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!mongoEnabled) {
    return NextResponse.json({ error: "Database is not configured" }, { status: 503 });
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
    await dbConnect();

    let categorySlug = "";
    try {
      const cat = await CategoryModel.findById(data.categoryId).lean();
      categorySlug = toDTO<Category>(cat)?.slug ?? "";
    } catch {
      categorySlug = "";
    }

    const doc = await ProductModel.findByIdAndUpdate(
      id,
      {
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
      },
      { new: true },
    ).lean();

    if (!doc) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ product: toDTO<Product>(doc) });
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

  if (!mongoEnabled) {
    return NextResponse.json({ error: "Database is not configured" }, { status: 503 });
  }

  const { id } = await params;

  try {
    await dbConnect();
    await ProductModel.findByIdAndDelete(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/products] delete failed", err);
    return NextResponse.json({ error: "Could not delete product" }, { status: 500 });
  }
}
