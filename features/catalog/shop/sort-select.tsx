"use client";

import * as React from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { ArrowUpDown } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SORT_OPTIONS, type SortOption } from "@/lib/constants";

const VALID_SORTS = new Set<string>(SORT_OPTIONS.map((o) => o.value));

/** Sort dropdown bound to the ?sort URL param. */
export function SortSelect() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const current = searchParams.get("sort");
  const value: SortOption =
    current && VALID_SORTS.has(current) ? (current as SortOption) : "newest";

  function onChange(next: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "newest") {
      params.delete("sort");
    } else {
      params.set("sort", next);
    }
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return (
    <div className="flex items-center gap-2">
      <ArrowUpDown className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger
          className="min-w-[11rem]"
          aria-label="Sort products"
        >
          <SelectValue placeholder="Sort by" />
        </SelectTrigger>
        <SelectContent>
          {SORT_OPTIONS.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
