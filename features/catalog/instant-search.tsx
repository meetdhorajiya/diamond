"use client";

import * as React from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface InstantSearchProps {
  /** Route to push results to (defaults to the current path). */
  basePath?: string;
  placeholder?: string;
  className?: string;
  /** Debounce delay in ms. */
  delay?: number;
  /** Auto-focus the field on mount. */
  autoFocus?: boolean;
}

/**
 * Debounced, URL-driven search box. On input it pushes ?q to `basePath`
 * (or the current path), preserving other params. Reusable across pages.
 */
export function InstantSearch({
  basePath,
  placeholder = "Search products…",
  className,
  delay = 300,
  autoFocus = false,
}: InstantSearchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const target = basePath ?? pathname;
  const urlQuery = searchParams.get("q") ?? "";
  const [value, setValue] = React.useState(urlQuery);

  // Sync when the URL query changes externally (chips, navigation, back button).
  React.useEffect(() => {
    setValue(urlQuery);
  }, [urlQuery]);

  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const pushQuery = React.useCallback(
    (next: string) => {
      const params = new URLSearchParams(searchParams.toString());
      const trimmed = next.trim();
      if (trimmed) params.set("q", trimmed);
      else params.delete("q");
      const query = params.toString();
      router.push(query ? `${target}?${query}` : target, { scroll: false });
    },
    [router, target, searchParams],
  );

  function schedulePush(next: string) {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => pushQuery(next), delay);
  }

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const next = e.target.value;
    setValue(next);
    schedulePush(next);
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (timerRef.current) clearTimeout(timerRef.current);
    pushQuery(value);
  }

  function clear() {
    if (timerRef.current) clearTimeout(timerRef.current);
    setValue("");
    pushQuery("");
  }

  return (
    <form role="search" onSubmit={onSubmit} className={cn("relative w-full", className)}>
      <label htmlFor="instant-search" className="sr-only">
        Search products
      </label>
      <Search
        className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <input
        id="instant-search"
        type="search"
        inputMode="search"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoFocus={autoFocus}
        autoComplete="off"
        className="h-12 w-full rounded-lg border border-input bg-card pl-11 pr-11 text-base text-foreground shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 [&::-webkit-search-cancel-button]:appearance-none"
      />
      {value && (
        <button
          type="button"
          onClick={clear}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      )}
    </form>
  );
}
