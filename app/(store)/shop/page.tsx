import { Suspense } from "react";
import type { Metadata } from "next";
import { getProducts } from "@/services/catalog";
import { ProductGrid } from "@/components/product/product-grid";
import { Skeleton } from "@/components/ui/skeleton";
import { InstantSearch } from "@/features/catalog/instant-search";

export const metadata: Metadata = {
  title: "Shop",
  description:
    "Browse and filter Demo's GIA and IGI certified loose natural diamonds by shape, carat, color, and clarity.",
  alternates: { canonical: "/shop" },
};

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<RawParams>;
}) {
  const params = await searchParams;
  const query = first(params.q);
  const category = first(params.category);

  const products = await getProducts({ q: query, category });

  const count = products.length;

  return (
    <div className="container-page py-8 md:py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold md:text-3xl">Diamond Vault</h1>
        <p className="mt-1 text-base text-muted-foreground">
          GIA &amp; IGI certified loose natural diamonds, precision graded for brilliance.
        </p>
      </div>

      {/* On-page search */}
      <Suspense fallback={<Skeleton className="h-12 w-full max-w-xl rounded-lg" />}>
        <div className="mb-6 max-w-xl">
          <InstantSearch basePath="/shop" placeholder="Search by shape, carat, clarity, or certificate..." />
        </div>
      </Suspense>

      <div className="min-w-0">
        <div className="mb-4">
          <p className="text-base text-muted-foreground" aria-live="polite">
            {count} {count === 1 ? "product" : "products"}
            {query ? (
              <>
                {" "}
                for <span className="font-medium text-foreground">“{query}”</span>
              </>
            ) : null}
          </p>
        </div>

        {count > 0 ? (
          <ProductGrid products={products} priorityCount={4} />
        ) : (
          <EmptyState hasQuery={Boolean(query)} />
        )}
      </div>
    </div>
  );
}

function EmptyState({ hasQuery }: { hasQuery: boolean }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-muted/30 px-6 py-16 text-center">
      <p className="text-xl font-semibold">No products found</p>
      <p className="mx-auto mt-2 max-w-md text-base text-muted-foreground">
        {hasQuery
          ? "We couldn't match your search. Try a different term."
          : "Check back soon to see more of our collection."}
      </p>
    </div>
  );
}
