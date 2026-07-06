"use client";

import * as React from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { X } from "lucide-react";
import { formatINR, cn } from "@/lib/utils";
import type { Category } from "@/types";

interface Chip {
  /** URL param(s) this chip clears when removed. */
  keys: string[];
  label: string;
}

/**
 * Renders removable chips for every active filter (except free-text search,
 * which the search box owns). Clicking a chip removes that filter from the URL.
 */
export function ActiveFilters({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const chips: Chip[] = [];

  const category = searchParams.get("category");
  if (category) {
    const cat = categories.find((c) => c.slug === category);
    chips.push({ keys: ["category"], label: cat?.name ?? category });
  }

  const color = searchParams.get("color");
  if (color) chips.push({ keys: ["color"], label: color });

  const size = searchParams.get("size");
  if (size) chips.push({ keys: ["size"], label: `Size ${size}` });

  const minPrice = searchParams.get("minPrice");
  const maxPrice = searchParams.get("maxPrice");
  if (minPrice || maxPrice) {
    const from = minPrice ? formatINR(Number(minPrice)) : formatINR(0);
    const to = maxPrice ? formatINR(Number(maxPrice)) : "any";
    chips.push({ keys: ["minPrice", "maxPrice"], label: `${from} – ${to}` });
  }

  if (searchParams.get("inStock") === "1") {
    chips.push({ keys: ["inStock"], label: "In stock" });
  }

  const minRating = searchParams.get("minRating");
  if (minRating) {
    chips.push({ keys: ["minRating"], label: `${minRating}★ & up` });
  }

  if (searchParams.get("trending") === "1") {
    chips.push({ keys: ["trending"], label: "Trending" });
  }
  if (searchParams.get("bestSeller") === "1") {
    chips.push({ keys: ["bestSeller"], label: "Best sellers" });
  }

  function removeChip(keys: string[]) {
    const params = new URLSearchParams(searchParams.toString());
    keys.forEach((k) => params.delete(k));
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  function clearAll() {
    const params = new URLSearchParams(searchParams.toString());
    chips.forEach((chip) => chip.keys.forEach((k) => params.delete(k)));
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Active filters">
      {chips.map((chip) => (
        <button
          key={chip.keys.join("-")}
          type="button"
          onClick={() => removeChip(chip.keys)}
          aria-label={`Remove filter ${chip.label}`}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5",
            "text-sm font-medium text-foreground transition-colors hover:bg-muted",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
        >
          <span>{chip.label}</span>
          <X className="size-4" aria-hidden="true" />
        </button>
      ))}
      {chips.length > 1 && (
        <button
          type="button"
          onClick={clearAll}
          className="ml-1 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Clear all
        </button>
      )}
    </div>
  );
}
