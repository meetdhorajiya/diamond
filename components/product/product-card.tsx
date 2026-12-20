import Link from "next/link";
import Image from "next/image";
import { ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Price } from "@/components/product/price";
import { StarRating } from "@/components/product/star-rating";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
import type { Product } from "@/types";

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const outOfStock = product.stock <= 0;
  const lowStock = !outOfStock && product.stock < LOW_STOCK_THRESHOLD;
  const labBadge = product.fabric.toUpperCase().includes("IGI") ? "IGI Certified" : "GIA Certified";

  return (
    <Link
      href={`/product/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/60 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="relative aspect-[4/4] overflow-hidden bg-muted/40">
        <Image
          src={product.images[0] ?? "/placeholder.svg"}
          alt={product.name}
          fill
          priority={priority}
          sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-108"
        />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/35 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        <div className="absolute left-2.5 top-2.5 flex flex-col gap-1">
          {product.bestSeller && <Badge variant="gold">Vault Signature</Badge>}
          {product.trending && !product.bestSeller && <Badge variant="secondary">Trending</Badge>}
        </div>
        <div className="absolute right-2.5 top-2.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-background/90 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-foreground shadow-sm backdrop-blur-sm">
            <ShieldCheck className="size-3 text-gold" aria-hidden="true" />
            {labBadge}
          </span>
        </div>
        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/75 backdrop-blur-[1px]">
            <Badge variant="muted" className="text-base">
              Reserved
            </Badge>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {product.fabric}
        </p>
        <h3 className="line-clamp-2 text-base font-semibold leading-snug group-hover:text-primary">
          {product.name}
        </h3>
        {(product.sizes.length > 0 || product.colors.length > 0) && (
          <p className="text-xs text-muted-foreground">
            {[product.sizes[0], product.colors[0]].filter(Boolean).join(" · ")}
          </p>
        )}
        {product.ratingCount > 0 && <StarRating value={product.ratingAvg} count={product.ratingCount} />}
        <div className="mt-auto pt-1">
          <Price price={product.price} discountPrice={product.discountPrice} size="sm" />
          {lowStock && (
            <p className="mt-0.5 text-xs font-medium text-destructive">
              Only {product.stock} in vault
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}
