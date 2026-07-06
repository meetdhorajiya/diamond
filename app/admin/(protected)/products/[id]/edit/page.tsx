import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { adminGetProduct, adminListCategories } from "@/lib/admin/data";
import { Button } from "@/components/ui/button";
import { ProductForm } from "@/features/admin/product-form";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [product, categories] = await Promise.all([
    adminGetProduct(id),
    adminListCategories(),
  ]);

  if (!product) notFound();

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2">
          <Link href="/admin/products">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to products
          </Link>
        </Button>
        <h1 className="font-serif text-3xl font-semibold">Edit Product</h1>
        <p className="mt-1 text-base text-muted-foreground">{product.name}</p>
      </div>

      <ProductForm categories={categories} product={product} />
    </div>
  );
}
