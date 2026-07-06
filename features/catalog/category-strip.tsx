import Link from "next/link";
import Image from "next/image";
import type { Category } from "@/types";

export function CategoryStrip({ categories }: { categories: Category[] }) {
  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-6 sm:gap-4">
      {categories.map((cat) => (
        <Link
          key={cat.$id}
          href={`/shop?category=${cat.slug}`}
          className="group flex flex-col items-center gap-2 text-center"
        >
          <div className="relative aspect-square w-full overflow-hidden rounded-full border-2 border-transparent bg-muted transition-colors group-hover:border-primary">
            <Image
              src={cat.image ?? "/placeholder.svg"}
              alt={cat.name}
              fill
              sizes="(max-width: 640px) 33vw, 16vw"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>
          <span className="text-sm font-medium leading-tight group-hover:text-primary sm:text-base">
            {cat.name}
          </span>
        </Link>
      ))}
    </div>
  );
}
