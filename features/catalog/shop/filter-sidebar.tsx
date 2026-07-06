"use client";

import * as React from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Star } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { formatINR, cn } from "@/lib/utils";
import type { Category } from "@/types";
import {
  SIZE_OPTIONS,
  COLOR_OPTIONS,
  COLOR_SWATCHES,
  PRICE_MIN,
  PRICE_MAX,
  PRICE_STEP,
  RATING_OPTIONS,
} from "./filter-options";

interface FilterSidebarProps {
  categories: Category[];
  /** Optional overrides; falls back to the static option sets. */
  colors?: string[];
  sizes?: string[];
  /** Invoked after a filter is applied (e.g. to close the mobile Sheet). */
  onApplied?: () => void;
}

function readNum(value: string | null, fallback: number): number {
  if (value === null) return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Faceted filter controls. Reads current state from the URL and pushes
 * merged query updates. Reused in the desktop sidebar and the mobile Sheet.
 */
export function FilterSidebar({
  categories,
  colors = [...COLOR_OPTIONS],
  sizes = [...SIZE_OPTIONS],
  onApplied,
}: FilterSidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const activeCategory = searchParams.get("category");
  const activeColor = searchParams.get("color");
  const activeSize = searchParams.get("size");
  const inStock = searchParams.get("inStock") === "1";
  const minRating = searchParams.get("minRating");

  // Local, uncommitted price range (committed on release for fewer navigations).
  const urlMin = readNum(searchParams.get("minPrice"), PRICE_MIN);
  const urlMax = readNum(searchParams.get("maxPrice"), PRICE_MAX);
  const [priceRange, setPriceRange] = React.useState<[number, number]>([urlMin, urlMax]);

  // Keep the slider in sync when the URL changes externally (chips, back button).
  React.useEffect(() => {
    setPriceRange([urlMin, urlMax]);
  }, [urlMin, urlMax]);

  const pushParams = React.useCallback(
    (mutate: (params: URLSearchParams) => void) => {
      const params = new URLSearchParams(searchParams.toString());
      mutate(params);
      const query = params.toString();
      router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
      onApplied?.();
    },
    [router, pathname, searchParams, onApplied],
  );

  function toggleSingle(key: string, value: string, isActive: boolean) {
    pushParams((params) => {
      if (isActive) params.delete(key);
      else params.set(key, value);
    });
  }

  function commitPrice(range: number[]) {
    const [min, max] = range;
    pushParams((params) => {
      if (min > PRICE_MIN) params.set("minPrice", String(min));
      else params.delete("minPrice");
      if (max < PRICE_MAX) params.set("maxPrice", String(max));
      else params.delete("maxPrice");
    });
  }

  function clearAll() {
    const params = new URLSearchParams(searchParams.toString());
    for (const key of [
      "category",
      "color",
      "size",
      "minPrice",
      "maxPrice",
      "inStock",
      "minRating",
    ]) {
      params.delete(key);
    }
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
    onApplied?.();
  }

  const hasAnyFilter =
    Boolean(activeCategory || activeColor || activeSize || minRating) ||
    inStock ||
    urlMin > PRICE_MIN ||
    urlMax < PRICE_MAX;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Filters</h2>
        {hasAnyFilter && (
          <Button variant="link" size="sm" className="h-auto p-0" onClick={clearAll}>
            Clear all
          </Button>
        )}
      </div>

      <Accordion
        type="multiple"
        defaultValue={["category", "price", "color", "size", "rating", "availability"]}
        className="w-full"
      >
        {/* Category */}
        <AccordionItem value="category">
          <AccordionTrigger>Category</AccordionTrigger>
          <AccordionContent>
            <ul className="space-y-1">
              {categories.map((cat) => {
                const isActive = activeCategory === cat.slug;
                return (
                  <li key={cat.$id}>
                    <button
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => toggleSingle("category", cat.slug, isActive)}
                      className={cn(
                        "tap-target flex w-full items-center rounded-md px-3 text-left text-base transition-colors hover:bg-muted",
                        isActive
                          ? "font-semibold text-primary"
                          : "text-foreground",
                      )}
                    >
                      {cat.name}
                    </button>
                  </li>
                );
              })}
            </ul>
          </AccordionContent>
        </AccordionItem>

        {/* Price */}
        <AccordionItem value="price">
          <AccordionTrigger>Price</AccordionTrigger>
          <AccordionContent>
            <div className="px-1 pt-2">
              <Slider
                min={PRICE_MIN}
                max={PRICE_MAX}
                step={PRICE_STEP}
                value={priceRange}
                onValueChange={(v) => setPriceRange([v[0], v[1]])}
                onValueCommit={commitPrice}
                aria-label="Price range"
                className="mb-4"
              />
              <div className="flex items-center justify-between text-base text-muted-foreground">
                <span>{formatINR(priceRange[0])}</span>
                <span>
                  {priceRange[1] >= PRICE_MAX
                    ? `${formatINR(PRICE_MAX)}+`
                    : formatINR(priceRange[1])}
                </span>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Colour */}
        <AccordionItem value="color">
          <AccordionTrigger>Colour</AccordionTrigger>
          <AccordionContent>
            <div className="grid grid-cols-2 gap-2">
              {colors.map((color) => {
                const isActive = activeColor === color;
                const id = `color-${color}`;
                return (
                  <label
                    key={color}
                    htmlFor={id}
                    className="tap-target flex cursor-pointer items-center gap-2 rounded-md px-2 hover:bg-muted"
                  >
                    <Checkbox
                      id={id}
                      checked={isActive}
                      onCheckedChange={() => toggleSingle("color", color, isActive)}
                      aria-label={`Colour ${color}`}
                    />
                    <span
                      className="inline-block size-4 shrink-0 rounded-full border border-border"
                      style={{ backgroundColor: COLOR_SWATCHES[color] ?? "transparent" }}
                      aria-hidden="true"
                    />
                    <span className="text-base">{color}</span>
                  </label>
                );
              })}
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Size */}
        <AccordionItem value="size">
          <AccordionTrigger>Size</AccordionTrigger>
          <AccordionContent>
            <div className="flex flex-wrap gap-2">
              {sizes.map((size) => {
                const isActive = activeSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    aria-pressed={isActive}
                    aria-label={`Size ${size}`}
                    onClick={() => toggleSingle("size", size, isActive)}
                    className={cn(
                      "flex h-12 min-w-12 items-center justify-center rounded-lg border px-3 text-base font-medium transition-colors",
                      isActive
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-input bg-card hover:bg-muted",
                    )}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Rating */}
        <AccordionItem value="rating">
          <AccordionTrigger>Rating</AccordionTrigger>
          <AccordionContent>
            <RadioGroup
              value={minRating ?? ""}
              onValueChange={(v) =>
                pushParams((params) => {
                  if (v) params.set("minRating", v);
                  else params.delete("minRating");
                })
              }
              className="space-y-1"
            >
              {RATING_OPTIONS.map((r) => {
                const id = `rating-${r}`;
                return (
                  <label
                    key={r}
                    htmlFor={id}
                    className="tap-target flex cursor-pointer items-center gap-3 rounded-md px-2 hover:bg-muted"
                  >
                    <RadioGroupItem id={id} value={String(r)} aria-label={`${r} stars and up`} />
                    <span className="flex items-center gap-1 text-base">
                      <span className="flex" aria-hidden="true">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={cn(
                              "size-4",
                              i < r ? "fill-gold text-gold" : "text-muted-foreground",
                            )}
                          />
                        ))}
                      </span>
                      &amp; up
                    </span>
                  </label>
                );
              })}
            </RadioGroup>
            {minRating && (
              <Button
                variant="link"
                size="sm"
                className="mt-1 h-auto p-0"
                onClick={() =>
                  pushParams((params) => params.delete("minRating"))
                }
              >
                Clear rating
              </Button>
            )}
          </AccordionContent>
        </AccordionItem>

        {/* Availability */}
        <AccordionItem value="availability">
          <AccordionTrigger>Availability</AccordionTrigger>
          <AccordionContent>
            <label
              htmlFor="filter-in-stock"
              className="tap-target flex cursor-pointer items-center gap-3 rounded-md px-2 hover:bg-muted"
            >
              <Checkbox
                id="filter-in-stock"
                checked={inStock}
                onCheckedChange={(checked) =>
                  pushParams((params) => {
                    if (checked) params.set("inStock", "1");
                    else params.delete("inStock");
                  })
                }
              />
              <span className="text-base">In stock only</span>
            </label>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
