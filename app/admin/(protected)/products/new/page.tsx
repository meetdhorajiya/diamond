import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { adminListCategories } from "@/lib/admin/data";
import { Button } from "@/components/ui/button";
import { ProductForm } from "@/features/admin/product-form";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const categories = await adminListCategories();

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2">
          <Link href="/admin/products">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to products
          </Link>
        </Button>
        <h1 className="font-serif text-3xl font-semibold">Add Product</h1>
      </div>

      <ProductForm categories={categories} />
    </div>
  );
}
