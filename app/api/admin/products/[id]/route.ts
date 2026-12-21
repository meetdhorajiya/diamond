import { NextResponse } from "next/server";

import { requireAdminApi } from "@/lib/admin/session";
import { deleteStoredImages } from "@/lib/storage";
import { dbConnect } from "@/lib/mongodb";
import { CategoryModel, ProductModel, toDTO } from "@/models";
import { isDev, mongoEnabled } from "@/lib/env";
import { deleteDevProduct, updateDevProduct } from "@/lib/dev-store";
import { productSchema } from "@/lib/validations";
import { slugify } from "@/lib/utils";
import { revalidateCatalog, revalidateProduct } from "@/lib/revalidate";
import type { Category, Product } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Update an existing product. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!mongoEnabled && !isDev) {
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
    if (!mongoEnabled) {
      const product = await updateDevProduct(id, data, images);
      if (!product) {
        return NextResponse.json({ error: "Product not found" }, { status: 404 });
      }
      revalidateProduct(product.slug);
      return NextResponse.json({ product });
    }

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

    const product = toDTO<Product>(doc);
    revalidateProduct(product?.slug);
    return NextResponse.json({ product });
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

  if (!mongoEnabled && !isDev) {
    return NextResponse.json({ error: "Database is not configured" }, { status: 503 });
  }

  const { id } = await params;

  try {
    if (!mongoEnabled) {
      const removed = await deleteDevProduct(id);
      if (removed) {
        revalidateProduct(removed.slug);
        await deleteStoredImages(removed.images ?? []);
      } else {
        revalidateCatalog();
      }
      return NextResponse.json({ ok: true });
    }

    await dbConnect();
    // Capture the slug (to drop the now-404 detail page) and images (to clean up
    // their orphaned files in Appwrite storage after the DB record is gone).
    const deleted = await ProductModel.findByIdAndDelete(id).select({ slug: 1, images: 1 }).lean();
    if (deleted) {
      const product = toDTO<Product>(deleted);
      revalidateProduct(product?.slug);
      // Delete the DB doc first, then best-effort remove the images so a storage
      // hiccup never leaves a half-deleted product. Failures are logged, not thrown.
      await deleteStoredImages(product?.images ?? []);
    } else {
      revalidateCatalog();
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/products] delete failed", err);
    return NextResponse.json({ error: "Could not delete product" }, { status: 500 });
  }
}
