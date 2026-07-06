import Link from "next/link";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Price } from "@/components/product/price";
import { StarRating } from "@/components/product/star-rating";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
import type { Product } from "@/types";

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const outOfStock = product.stock <= 0;
  const lowStock = !outOfStock && product.stock < LOW_STOCK_THRESHOLD;

  return (
    <Link
      href={`/product/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-muted">
        <Image
          src={product.images[0] ?? "/placeholder.svg"}
          alt={product.name}
          fill
          priority={priority}
          sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute left-2 top-2 flex flex-col gap-1">
          {product.bestSeller && <Badge variant="gold">Best Seller</Badge>}
          {product.trending && !product.bestSeller && <Badge variant="secondary">Trending</Badge>}
        </div>
        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70">
            <Badge variant="muted" className="text-base">
              Out of Stock
            </Badge>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{product.fabric}</p>
        <h3 className="line-clamp-2 text-base font-medium leading-snug group-hover:text-primary">
          {product.name}
        </h3>
        {product.ratingCount > 0 && <StarRating value={product.ratingAvg} count={product.ratingCount} />}
        <Price price={product.price} discountPrice={product.discountPrice} size="sm" />
        {lowStock && <p className="text-sm font-medium text-destructive">Only {product.stock} left</p>}
      </div>
    </Link>
  );
}
