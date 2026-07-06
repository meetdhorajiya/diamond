import { Suspense } from "react";
import type { Metadata } from "next";
import { getProducts, getCategories, type ProductFilters } from "@/services/catalog";
import { ProductGrid } from "@/components/product/product-grid";
import { Skeleton } from "@/components/ui/skeleton";
import { SORT_OPTIONS, type SortOption } from "@/lib/constants";
import { FilterSidebar } from "@/features/catalog/shop/filter-sidebar";
import { SortSelect } from "@/features/catalog/shop/sort-select";
import { ActiveFilters } from "@/features/catalog/shop/active-filters";
import { MobileFilterButton } from "@/features/catalog/shop/mobile-filter-button";
import { InstantSearch } from "@/features/catalog/instant-search";

export const metadata: Metadata = {
  title: "Shop",
  description:
    "Browse Tebha's cotton-linen womenswear. Filter by category, colour, size and price, and sort to find your everyday favourites.",
  alternates: { canonical: "/shop" },
};

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function toNumber(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

const VALID_SORTS = new Set<string>(SORT_OPTIONS.map((o) => o.value));

function parseFilters(params: RawParams): ProductFilters {
  const sortRaw = first(params.sort);
  const sort: SortOption | undefined =
    sortRaw && VALID_SORTS.has(sortRaw) ? (sortRaw as SortOption) : undefined;

  return {
    q: first(params.q),
    category: first(params.category),
    color: first(params.color),
    size: first(params.size),
    minPrice: toNumber(first(params.minPrice)),
    maxPrice: toNumber(first(params.maxPrice)),
    inStock: first(params.inStock) === "1",
    minRating: toNumber(first(params.minRating)),
    trending: first(params.trending) === "1" ? true : undefined,
    bestSeller: first(params.bestSeller) === "1" ? true : undefined,
    sort,
  };
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<RawParams>;
}) {
  const params = await searchParams;
  const filters = parseFilters(params);

  const [products, categories] = await Promise.all([
    getProducts(filters),
    getCategories(),
  ]);

  const query = filters.q;
  const count = products.length;

  return (
    <div className="container-page py-8 md:py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold md:text-3xl">Shop</h1>
        <p className="mt-1 text-base text-muted-foreground">
          Soft, breathable cotton-linen pieces for every day.
        </p>
      </div>

      {/* On-page search */}
      <Suspense fallback={<Skeleton className="h-12 w-full max-w-xl rounded-lg" />}>
        <div className="mb-6 max-w-xl">
          <InstantSearch basePath="/shop" placeholder="Search Tebha products…" />
        </div>
      </Suspense>

      <div className="lg:grid lg:grid-cols-[16rem_1fr] lg:gap-8">
        {/* Desktop sidebar */}
        <aside className="hidden lg:block" aria-label="Product filters">
          <div className="sticky top-24">
            <Suspense fallback={<FilterSkeleton />}>
              <FilterSidebar categories={categories} />
            </Suspense>
          </div>
        </aside>

        <div className="min-w-0">
          {/* Toolbar: mobile filter trigger + sort + count */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Suspense fallback={<Skeleton className="h-12 w-28 rounded-lg lg:hidden" />}>
                <MobileFilterButton categories={categories} />
              </Suspense>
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
            <Suspense fallback={<Skeleton className="h-12 w-44 rounded-lg" />}>
              <SortSelect />
            </Suspense>
          </div>

          {/* Active filter chips */}
          <Suspense fallback={null}>
            <div className="mb-4">
              <ActiveFilters categories={categories} />
            </div>
          </Suspense>

          {count > 0 ? (
            <ProductGrid products={products} priorityCount={4} />
          ) : (
            <EmptyState hasQuery={Boolean(query)} />
          )}
        </div>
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
          ? "We couldn't match your search. Try a different term or clear some filters."
          : "Try adjusting or clearing your filters to see more of our collection."}
      </p>
    </div>
  );
}

function FilterSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-6 w-24" />
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} className="h-12 w-full rounded-lg" />
      ))}
    </div>
  );
}
