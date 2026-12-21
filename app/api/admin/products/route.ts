import { NextResponse } from "next/server";

import { requireAdminApi } from "@/lib/admin/session";
import { dbConnect } from "@/lib/mongodb";
import { CategoryModel, ProductModel, toDTO, toDTOs } from "@/models";
import { isDev, mongoEnabled } from "@/lib/env";
import { createDevProduct, getDevProducts } from "@/lib/dev-store";
import { productSchema } from "@/lib/validations";
import { slugify } from "@/lib/utils";
import { revalidateProduct } from "@/lib/revalidate";
import type { Category, Product } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** List all products for the admin table. */
export async function GET() {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!mongoEnabled && !isDev) {
    return NextResponse.json({ error: "Database is not configured" }, { status: 503 });
  }

  if (!mongoEnabled) {
    const products = await getDevProducts({ includeAllStatuses: true });
    return NextResponse.json({ products });
  }

  try {
    await dbConnect();
    const docs = await ProductModel.find().sort({ createdAt: -1 }).limit(200).lean();
    return NextResponse.json({ products: toDTOs<Product>(docs) });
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

  if (!mongoEnabled && !isDev) {
    return NextResponse.json({ error: "Database is not configured" }, { status: 503 });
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
    if (!mongoEnabled) {
      const product = await createDevProduct(data, images);
      revalidateProduct(product.slug);
      return NextResponse.json({ product }, { status: 201 });
    }

    await dbConnect();

    // Resolve the category slug so catalog filters keep working.
    let categorySlug = "";
    try {
      const cat = await CategoryModel.findById(data.categoryId).lean();
      categorySlug = toDTO<Category>(cat)?.slug ?? "";
    } catch {
      categorySlug = "";
    }

    const created = await ProductModel.create({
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

    const product = toDTO<Product>(created.toObject());
    revalidateProduct(product?.slug);
    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    console.error("[admin/products] create failed", err);
    return NextResponse.json({ error: "Could not create product" }, { status: 500 });
  }
}
