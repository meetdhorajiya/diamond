import { BRAND } from "@/lib/constants";
import { effectivePrice } from "@/lib/utils";
import type { Product } from "@/types";

/**
 * Emits schema.org Product structured data (JSON-LD) for rich search results.
 * Rendered in the product detail page <head> via a script tag. Server-safe.
 */
export function ProductJsonLd({ product }: { product: Product }) {
  const price = effectivePrice(product.price, product.discountPrice);
  const availability =
    product.stock > 0
      ? "https://schema.org/InStock"
      : "https://schema.org/OutOfStock";

  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: product.images.length > 0 ? product.images : undefined,
    description: product.description,
    sku: product.sku,
    brand: {
      "@type": "Brand",
      name: BRAND.name,
    },
    offers: {
      "@type": "Offer",
      url: `${BRAND.url}/product/${product.slug}`,
      priceCurrency: "INR",
      price: price.toFixed(2),
      availability,
      seller: {
        "@type": "Organization",
        name: BRAND.name,
      },
    },
  };

  if (product.ratingCount > 0) {
    jsonLd.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: product.ratingAvg.toFixed(1),
      reviewCount: product.ratingCount,
      bestRating: 5,
      worstRating: 1,
    };
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
