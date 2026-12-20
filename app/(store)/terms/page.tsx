import type { Metadata } from "next";
import { getCmsPage } from "@/services/cms";
import { Prose } from "@/components/prose";
import { BRAND } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "The terms and conditions that govern your use of the Demo website and your diamond acquisitions.",
  alternates: { canonical: "/terms" },
  openGraph: {
    title: `Terms & Conditions - ${BRAND.name}`,
    description:
      "The terms and conditions that govern your use of the Demo website and your diamond acquisitions.",
    url: `${BRAND.url}/terms`,
    type: "website",
  },
};

// ISR: CMS content is edited infrequently; a CMS save busts this on demand.
export const revalidate = 3600;

export default async function TermsPage() {
  const page = await getCmsPage("terms");

  return (
    <div className="container-page py-10 md:py-14">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold md:text-4xl">
          {page?.title ?? "Terms & Conditions"}
        </h1>
      </header>

      <section aria-label="Terms and Conditions">
        {page ? (
          <Prose content={page.content} />
        ) : (
          <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
            Our full terms and conditions will be available here shortly. For
            any questions, please contact us at {BRAND.supportEmail}.
          </p>
        )}
      </section>
    </div>
  );
}
