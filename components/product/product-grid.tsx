import { ProductCard } from "@/components/product/product-card";
import type { Product } from "@/types";

export function ProductGrid({
  products,
  priorityCount = 0,
}: {
  products: Product[];
  priorityCount?: number;
}) {
  if (products.length === 0) {
    return (
      <p className="py-12 text-center text-lg text-muted-foreground">No products found.</p>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {products.map((product, i) => (
        <ProductCard key={product.$id} product={product} priority={i < priorityCount} />
      ))}
    </div>
  );
}
