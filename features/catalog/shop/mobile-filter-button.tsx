"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { Category } from "@/types";
import { FilterSidebar } from "./filter-sidebar";

const FILTER_KEYS = [
  "category",
  "color",
  "size",
  "minPrice",
  "maxPrice",
  "inStock",
  "minRating",
] as const;

/** Mobile-only trigger that opens the filter controls inside a Sheet. */
export function MobileFilterButton({
  categories,
  colors,
  sizes,
}: {
  categories: Category[];
  colors?: string[];
  sizes?: string[];
}) {
  const [open, setOpen] = React.useState(false);
  const searchParams = useSearchParams();

  const activeCount = FILTER_KEYS.reduce(
    (count, key) => count + (searchParams.get(key) ? 1 : 0),
    0,
  );

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="lg" className="lg:hidden" aria-label="Open filters">
          <SlidersHorizontal aria-hidden="true" />
          Filters
          {activeCount > 0 && (
            <Badge variant="default" className="ml-1 px-2 py-0.5 text-xs">
              {activeCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[88%] max-w-sm overflow-y-auto">
        <SheetHeader className="pb-2">
          <SheetTitle>Filters</SheetTitle>
        </SheetHeader>
        <div className="px-6 pb-8">
          <FilterSidebar
            categories={categories}
            colors={colors}
            sizes={sizes}
            onApplied={() => setOpen(false)}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
}
