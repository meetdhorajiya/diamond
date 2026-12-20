import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import {
  getProductBySlug,
  getRelatedProducts,
  getProductReviews,
  getProducts,
} from "@/services/catalog";
import { Section, SectionHeading } from "@/components/layout/section";
import { ProductGrid } from "@/components/product/product-grid";
import { Price } from "@/components/product/price";
import { StarRating } from "@/components/product/star-rating";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Gallery } from "@/features/catalog/product/gallery";
import { ProductActions } from "@/features/catalog/product/product-actions";
import { ReviewsList } from "@/features/catalog/product/reviews-list";
import { ProductJsonLd } from "@/lib/seo/product-jsonld";
import { BRAND } from "@/lib/constants";

// ISR: product pages were fully dynamic (a DB round-trip on every view). Cache
// the rendered page and revalidate every 5 minutes; admin edits bust it on
// demand via revalidatePath. Live stock is still re-checked at checkout.
export const revalidate = 300;

/**
 * Prerender the active catalogue at build time; any other slug (e.g. a product
 * added later) is rendered on first request and then cached (dynamicParams
 * defaults to true). Returning an array - even empty - is what enables runtime
 * ISR caching for this dynamic route.
 */
export async function generateStaticParams() {
  const products = await getProducts({ limit: 100 });
  return products.map((p) => ({ slug: p.slug }));
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    return { title: "Product not found" };
  }

  const description =
    product.description.length > 160
      ? `${product.description.slice(0, 157)}…`
      : product.description;

  return {
    title: product.name,
    description,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: {
      type: "website",
      title: `${product.name} · ${BRAND.name}`,
      description,
      url: `${BRAND.url}/product/${product.slug}`,
      images: product.images.map((url) => ({ url, alt: product.name })),
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name} · ${BRAND.name}`,
      description,
      images: product.images,
    },
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [related, reviews] = await Promise.all([
    getRelatedProducts(product, 4),
    getProductReviews(product.$id),
  ]);

  return (
    <>
      <ProductJsonLd product={product} />

      <div className="container-page py-6 md:py-10">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-1">
            <li>
              <Link href="/" className="hover:text-foreground hover:underline">
                Home
              </Link>
            </li>
            <ChevronRight className="size-4" aria-hidden />
            <li>
              <Link href="/shop" className="hover:text-foreground hover:underline">
                Shop
              </Link>
            </li>
            {product.categorySlug && (
              <>
                <ChevronRight className="size-4" aria-hidden />
                <li>
                  <Link
                    href={`/shop?category=${product.categorySlug}`}
                    className="hover:text-foreground hover:underline"
                  >
                    {product.categorySlug.replace(/-/g, " ")}
                  </Link>
                </li>
              </>
            )}
            <ChevronRight className="size-4" aria-hidden />
            <li aria-current="page" className="text-foreground">
              {product.name}
            </li>
          </ol>
        </nav>

        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          {/* Gallery */}
          <Gallery images={product.images} name={product.name} />

          {/* Buy column */}
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              {product.bestSeller && <Badge variant="gold">Best Seller</Badge>}
              {product.trending && <Badge variant="secondary">Trending</Badge>}
              {product.featured && <Badge variant="outline">Featured</Badge>}
            </div>

            <h1 className="text-3xl font-semibold leading-tight md:text-4xl">{product.name}</h1>

            {product.ratingCount > 0 && (
              <StarRating value={product.ratingAvg} count={product.ratingCount} size="md" />
            )}

            <Price price={product.price} discountPrice={product.discountPrice} size="lg" />

            <dl className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-muted/30 p-4 text-sm sm:grid-cols-2">
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs uppercase tracking-wider text-muted-foreground">
                  Certification &amp; Cut
                </dt>
                <dd className="font-semibold text-foreground">{product.fabric}</dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs uppercase tracking-wider text-muted-foreground">
                  Vault ID / SKU
                </dt>
                <dd className="font-semibold text-foreground">{product.sku}</dd>
              </div>
            </dl>

            {product.description && (
              <p className="text-lg leading-relaxed text-muted-foreground">
                {product.description.split("\n")[0]}
              </p>
            )}

            <Separator />

            <ProductActions product={product} />
          </div>
        </div>

        {/* Full description */}
        {product.description && (
          <section className="mt-12 max-w-3xl" aria-labelledby="description-heading">
            <h2 id="description-heading" className="text-2xl font-semibold">
              Gemological Dossier &amp; Details
            </h2>
            <div className="mt-4 space-y-3 text-lg leading-relaxed text-foreground">
              {product.description.split("\n").map((para, i) =>
                para.trim() ? <p key={i}>{para}</p> : null,
              )}
            </div>
          </section>
        )}

        {/* Reviews */}
        <section className="mt-12 max-w-3xl" aria-labelledby="reviews-heading">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="reviews-heading" className="text-2xl font-semibold">
              Customer Reviews
            </h2>
            {product.ratingCount > 0 && (
              <StarRating value={product.ratingAvg} count={product.ratingCount} size="md" />
            )}
          </div>

          <Separator className="my-4" />

          <ReviewsList reviews={reviews} />

          <div className="mt-6 rounded-xl border border-border bg-muted/40 p-5">
            <p className="text-base text-muted-foreground">
              Purchased this item? You can share a review from your{" "}
              <Link href="/orders" className="font-medium text-primary hover:underline">
                orders
              </Link>{" "}
              once it&apos;s delivered. Only verified buyers can review.
            </p>
          </div>
        </section>
      </div>

      {/* Related products */}
      {related.length > 0 && (
        <div className="bg-secondary/5">
          <Section>
            <SectionHeading title="You may also like" subtitle="More from this collection" />
            <ProductGrid products={related} />
          </Section>
        </div>
      )}
    </>
  );
}
