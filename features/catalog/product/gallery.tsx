"use client";

import * as React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Product image gallery: a large main image with a thumbnail strip.
 * Keyboard accessible - thumbnails are real buttons and arrow keys move
 * between them. Elder-friendly large tap targets on the thumbnails.
 */
export function Gallery({ images, name }: { images: string[]; name: string }) {
  const gallery = images.length > 0 ? images : ["/placeholder.svg"];
  const [active, setActive] = React.useState(0);
  const thumbRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  function focusThumb(index: number) {
    const next = (index + gallery.length) % gallery.length;
    setActive(next);
    thumbRefs.current[next]?.focus();
  }

  function onThumbKeyDown(e: React.KeyboardEvent, index: number) {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      focusThumb(index + 1);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      focusThumb(index - 1);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-[3/4] overflow-hidden rounded-xl border border-border bg-muted">
        <Image
          key={gallery[active]}
          src={gallery[active]}
          alt={`${name} - image ${active + 1} of ${gallery.length}`}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover"
        />
      </div>

      {gallery.length > 1 && (
        <div
          role="group"
          aria-label={`${name} image thumbnails`}
          className="flex flex-wrap gap-2"
        >
          {gallery.map((src, i) => (
            <button
              key={src + i}
              ref={(el) => {
                thumbRefs.current[i] = el;
              }}
              type="button"
              onClick={() => setActive(i)}
              onKeyDown={(e) => onThumbKeyDown(e, i)}
              aria-label={`View image ${i + 1} of ${gallery.length}`}
              aria-pressed={active === i}
              className={cn(
                "relative size-16 shrink-0 overflow-hidden rounded-lg border-2 bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-20",
                active === i ? "border-primary" : "border-border hover:border-muted-foreground",
              )}
            >
              <Image
                src={src}
                alt=""
                fill
                sizes="80px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
