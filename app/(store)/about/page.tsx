import type { Metadata } from "next";
import { getCmsPage } from "@/services/cms";
import { Prose } from "@/components/prose";
import { BRAND } from "@/lib/constants";

export const metadata: Metadata = {
  title: "About Us",
  description: `Learn the Tebha story — natural cotton-linen womenswear, thoughtfully made in India ${BRAND.tagline.toLowerCase()}.`,
  alternates: { canonical: "/about" },
  openGraph: {
    title: `About Us — ${BRAND.name}`,
    description: `Learn the Tebha story — natural cotton-linen womenswear, thoughtfully made in India ${BRAND.tagline.toLowerCase()}.`,
    url: `${BRAND.url}/about`,
    type: "website",
  },
};

// ISR: CMS content is edited infrequently; a CMS save busts this on demand.
export const revalidate = 3600;

export default async function AboutPage() {
  const page = await getCmsPage("about");

  return (
    <div className="container-page py-10 md:py-14">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold md:text-4xl">
          {page?.title ?? "About Tebha"}
        </h1>
        <p className="mt-2 text-lg text-muted-foreground">{BRAND.tagline}</p>
      </header>

      <section aria-label="About Tebha">
        {page ? (
          <Prose content={page.content} />
        ) : (
          <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
            {BRAND.description}
          </p>
        )}
      </section>
    </div>
  );
}
