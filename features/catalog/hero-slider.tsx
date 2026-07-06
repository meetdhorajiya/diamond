"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Banner } from "@/types";

export function HeroSlider({ banners }: { banners: Banner[] }) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
  const [selected, setSelected] = React.useState(0);

  const onSelect = React.useCallback(() => {
    if (emblaApi) setSelected(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  React.useEffect(() => {
    if (!emblaApi) return;
    emblaApi.on("select", onSelect);
    onSelect();
    // Auto-advance every 6s.
    const id = setInterval(() => emblaApi.scrollNext(), 6000);
    return () => {
      clearInterval(id);
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, onSelect]);

  if (banners.length === 0) return null;

  return (
    <div className="relative">
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex">
          {banners.map((banner, i) => (
            <div key={banner.$id} className="relative min-w-0 flex-[0_0_100%]">
              <div className="relative aspect-[16/10] w-full sm:aspect-[21/9]">
                <Image
                  src={banner.image}
                  alt={banner.title}
                  fill
                  priority={i === 0}
                  sizes="100vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-black/20 to-transparent" />
                <div className="container-page absolute inset-0 flex flex-col justify-center">
                  <div className="max-w-lg text-white">
                    <h2 className="font-serif text-3xl font-semibold drop-shadow-sm sm:text-5xl">
                      {banner.title}
                    </h2>
                    {banner.subtitle && (
                      <p className="mt-3 text-lg drop-shadow-sm sm:text-xl">{banner.subtitle}</p>
                    )}
                    {banner.ctaLink && (
                      <Button asChild size="lg" className="mt-6">
                        <Link href={banner.ctaLink}>{banner.ctaLabel ?? "Shop Now"}</Link>
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {banners.length > 1 && (
        <>
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous slide"
            onClick={() => emblaApi?.scrollPrev()}
            className="absolute left-3 top-1/2 hidden -translate-y-1/2 bg-background/80 md:flex"
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next slide"
            onClick={() => emblaApi?.scrollNext()}
            className="absolute right-3 top-1/2 hidden -translate-y-1/2 bg-background/80 md:flex"
          >
            <ChevronRight />
          </Button>
          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
            {banners.map((_, i) => (
              <button
                key={i}
                aria-label={`Go to slide ${i + 1}`}
                onClick={() => emblaApi?.scrollTo(i)}
                className={cn(
                  "h-2.5 rounded-full bg-white/60 transition-all",
                  i === selected ? "w-6 bg-white" : "w-2.5",
                )}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
