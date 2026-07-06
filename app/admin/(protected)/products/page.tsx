import Link from "next/link";
import { Plus, AlertTriangle, PackageX } from "lucide-react";

import { adminListProducts } from "@/lib/admin/data";
import { formatINR, effectivePrice } from "@/lib/utils";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ProductRowActions } from "@/features/admin/product-row-actions";

export const dynamic = "force-dynamic";

const STATUS_VARIANT = {
  active: "success",
  draft: "muted",
  archived: "outline",
} as const;

export default async function AdminProductsPage() {
  const products = await adminListProducts();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Products</h1>
          <p className="mt-1 text-base text-muted-foreground">
            {products.length} {products.length === 1 ? "product" : "products"}
          </p>
        </div>
        <Button asChild size="lg">
          <Link href="/admin/products/new">
            <Plus className="size-5" aria-hidden="true" />
            Add Product
          </Link>
        </Button>
      </div>

      {products.length === 0 ? (
        <Card>
          <CardContent className="py-14 text-center">
            <p className="text-lg font-medium">No products yet</p>
            <p className="mt-1 text-base text-muted-foreground">
              Add your first product to get started.
            </p>
            <Button asChild size="lg" className="mt-5">
              <Link href="/admin/products/new">
                <Plus className="size-5" aria-hidden="true" />
                Add Product
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-border text-sm text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Product</th>
                    <th className="px-4 py-3 font-medium">SKU</th>
                    <th className="px-4 py-3 font-medium">Price</th>
                    <th className="px-4 py-3 font-medium">Stock</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => {
                    const price = effectivePrice(p.price, p.discountPrice);
                    const outOfStock = p.stock <= 0;
                    const lowStock = !outOfStock && p.stock < LOW_STOCK_THRESHOLD;
                    return (
                      <tr key={p.$id} className="border-b border-border last:border-0">
                        <td className="px-4 py-3">
                          <span className="font-medium">{p.name}</span>
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">{p.sku}</td>
                        <td className="px-4 py-3">
                          <span className="font-medium">{formatINR(price)}</span>
                          {p.discountPrice && p.discountPrice < p.price ? (
                            <span className="ml-2 text-sm text-muted-foreground line-through">
                              {formatINR(p.price)}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          {outOfStock ? (
                            <span className="inline-flex items-center gap-1 text-sm font-medium text-destructive">
                              <PackageX className="size-4" aria-hidden="true" />
                              Out of stock
                            </span>
                          ) : lowStock ? (
                            <span className="inline-flex items-center gap-1 text-sm font-medium text-gold">
                              <AlertTriangle className="size-4" aria-hidden="true" />
                              {p.stock} left
                            </span>
                          ) : (
                            <span className="text-base">{p.stock}</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={STATUS_VARIANT[p.status]} className="capitalize">
                            {p.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <ProductRowActions id={p.$id} name={p.name} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
