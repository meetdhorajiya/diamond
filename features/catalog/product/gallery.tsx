"use client";

import * as React from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Product image gallery: a large main image with a thumbnail strip.
 *
 * Multi-image products play as an auto slideshow (a gentle crossfade) and can
 * also be driven manually on both desktop and mobile: swipe the main image, tap
 * the arrows or dots, click a thumbnail, or use the keyboard. The slideshow
 * pauses while the mouse hovers the image and has an explicit play/pause
 * control so it can be stopped everywhere. It respects the reduced-motion
 * setting. The on-image controls sit high on the page so the fixed mobile buy
 * bar never covers them.
 */
// Minimum horizontal travel (px) before a drag counts as a swipe.
const SWIPE_THRESHOLD = 40;
// How long each image is shown before the slideshow advances.
const AUTO_ADVANCE_MS = 4000;

export function Gallery({ images, name }: { images: string[]; name: string }) {
  const gallery = images.length > 0 ? images : ["/placeholder.svg"];
  const multiple = gallery.length > 1;

  const [active, setActive] = React.useState(0);
  const [playing, setPlaying] = React.useState(true);
  const [hovering, setHovering] = React.useState(false);
  // True while the user drags/swipes the main image or the tab is hidden. The
  // slideshow stops during either, then resumes once the reason clears.
  const [paused, setPaused] = React.useState(false);
  // Set once after mount so the reduced-motion check is SSR-safe (matchMedia is
  // browser only). Reduced-motion users never get an auto-advance.
  const [reducedMotion, setReducedMotion] = React.useState(false);

  const thumbRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const swipeStart = React.useRef<{ x: number; y: number } | null>(null);

  // Jump to a specific image. Changing `active` re-arms the timer on its own, so
  // a tap always gets a full interval before the next slide.
  const select = React.useCallback((index: number) => {
    setActive(index);
  }, []);

  // Move by delta with wraparound.
  const step = React.useCallback(
    (delta: number) => {
      setActive((current) => (current + delta + gallery.length) % gallery.length);
    },
    [gallery.length],
  );

  function focusThumb(index: number) {
    const next = (index + gallery.length) % gallery.length;
    select(next);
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

  // Auto-advance the slideshow. Off while hovering (desktop), paused (drag or
  // hidden tab), explicitly stopped, for a single image, or when the OS asks for
  // reduced motion. Because `active` is a dependency, every change (auto OR
  // manual) re-arms the timer from zero, so a manual tap gets a full interval.
  React.useEffect(() => {
    if (!multiple || !playing || hovering || paused || reducedMotion) return;
    const id = window.setTimeout(() => step(1), AUTO_ADVANCE_MS);
    return () => window.clearTimeout(id);
  }, [active, multiple, playing, hovering, paused, reducedMotion, gallery.length, step]);

  // Read reduced motion once after mount (SSR-safe) and keep it current if the
  // setting changes while the page is open.
  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Pause while the tab is hidden so the slideshow does not silently skip ahead
  // in the background, then resume when it is visible again.
  React.useEffect(() => {
    const onVisibility = () => setPaused(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  function onPointerDown(e: React.PointerEvent) {
    if (!multiple) return;
    // A tap that lands on a control button should stay a click, not a swipe, so
    // skip pointer capture in that case (capture can swallow the click).
    if ((e.target as HTMLElement).closest("button")) return;
    swipeStart.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
    // Real swipe tracking has begun: hold the slideshow so it does not advance
    // out from under the finger.
    setPaused(true);
  }

  function onPointerMove(e: React.PointerEvent) {
    const start = swipeStart.current;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    // Only act on a clearly horizontal gesture so vertical page scrolling
    // (touch-action: pan-y) is left untouched.
    if (Math.abs(dx) < SWIPE_THRESHOLD || Math.abs(dx) <= Math.abs(dy)) return;
    swipeStart.current = null;
    setPaused(false);
    step(dx < 0 ? 1 : -1); // swipe left -> next, swipe right -> previous
  }

  function endSwipe() {
    swipeStart.current = null;
    setPaused(false);
  }

  function onPointerEnter(e: React.PointerEvent) {
    if (e.pointerType === "mouse") setHovering(true);
  }

  function onPointerLeave(e: React.PointerEvent) {
    if (e.pointerType === "mouse") setHovering(false);
  }

  const controlBtn =
    "absolute z-10 flex items-center justify-center rounded-full bg-background/70 text-foreground shadow-md backdrop-blur transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <div className="flex flex-col gap-3">
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endSwipe}
        onPointerCancel={endSwipe}
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
        className="relative aspect-[3/4] touch-pan-y select-none overflow-hidden rounded-xl border border-border bg-muted"
      >
        {/* Images are stacked and cross-faded so the slideshow is smooth and
            every image is preloaded (no flash when it advances). */}
        {gallery.map((src, i) => (
          <Image
            key={src + i}
            src={src}
            alt={i === active ? `${name} - image ${i + 1} of ${gallery.length}` : ""}
            fill
            priority={i === 0}
            sizes="(max-width: 1024px) 100vw, 50vw"
            draggable={false}
            aria-hidden={i === active ? undefined : true}
            className={cn(
              "object-cover transition-opacity duration-500 ease-out",
              i === active ? "opacity-100" : "opacity-0",
            )}
          />
        ))}

        {multiple && (
          <>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous image"
              className={cn(controlBtn, "left-2 top-1/2 size-9 -translate-y-1/2 sm:size-10")}
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next image"
              className={cn(controlBtn, "right-2 top-1/2 size-9 -translate-y-1/2 sm:size-10")}
            >
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? "Pause slideshow" : "Play slideshow"}
              aria-pressed={playing}
              className={cn(controlBtn, "right-2 top-2 size-9")}
            >
              {playing ? (
                <Pause className="size-4" aria-hidden="true" />
              ) : (
                <Play className="size-4" aria-hidden="true" />
              )}
            </button>

            <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center">
              <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-background/40 px-3 py-2 shadow-md backdrop-blur">
                {gallery.map((src, i) => (
                  <button
                    key={src + i}
                    type="button"
                    onClick={() => select(i)}
                    aria-label={`Go to image ${i + 1} of ${gallery.length}`}
                    aria-current={active === i}
                    className="flex items-center justify-center rounded-full p-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span
                      className={cn(
                        "block h-2 rounded-full transition-all",
                        active === i ? "w-5 bg-primary" : "w-2 bg-background/70",
                      )}
                    />
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {multiple && (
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
              onClick={() => select(i)}
              onKeyDown={(e) => onThumbKeyDown(e, i)}
              aria-label={`View image ${i + 1} of ${gallery.length}`}
              aria-pressed={active === i}
              className={cn(
                "relative size-16 shrink-0 overflow-hidden rounded-lg border-2 bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-20",
                active === i ? "border-primary" : "border-border hover:border-muted-foreground",
              )}
            >
              <Image src={src} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
