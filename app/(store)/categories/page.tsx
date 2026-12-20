import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { getCategories } from "@/services/catalog";
import { Section, SectionHeading } from "@/components/layout/section";

export const metadata: Metadata = {
  title: "Diamond Shapes",
  description:
    "Explore Demo's certified loose diamonds by shape: Round Brilliant, Oval, Princess, Emerald, Cushion, and Pear.",
  alternates: { canonical: "/categories" },
};

// ISR: categories change rarely - refresh at most hourly.
export const revalidate = 3600;

export default async function CategoriesPage() {
  const categories = await getCategories();

  return (
    <Section>
      <SectionHeading
        title="Shop by Diamond Shape"
        subtitle="Explore GIA & IGI certified loose diamonds by cut and silhouette"
      />

      {categories.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-muted/30 px-6 py-16 text-center text-lg text-muted-foreground">
          Categories are coming soon.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <li key={cat.$id}>
              <Link
                href={`/shop?category=${cat.slug}`}
                className="group block overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                aria-label={`Shop ${cat.name}`}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
                  <Image
                    src={cat.image ?? "/placeholder.svg"}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                </div>
                <div className="flex items-center justify-between gap-3 px-5 py-4">
                  <span className="text-xl font-semibold group-hover:text-primary">
                    {cat.name}
                  </span>
                  <ArrowRight
                    className="size-5 shrink-0 text-primary transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
