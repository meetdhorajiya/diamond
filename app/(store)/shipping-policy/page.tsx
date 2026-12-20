import type { Metadata } from "next";
import { getCmsPage } from "@/services/cms";
import { Prose } from "@/components/prose";
import { BRAND } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Shipping Policy",
  description:
    "How Demo ships certified loose diamonds with insured vault-to-door delivery, timelines, and tracking across India.",
  alternates: { canonical: "/shipping-policy" },
  openGraph: {
    title: `Shipping Policy - ${BRAND.name}`,
    description:
      "How Demo ships certified loose diamonds with insured vault-to-door delivery, timelines, and tracking across India.",
    url: `${BRAND.url}/shipping-policy`,
    type: "website",
  },
};

// ISR: CMS content is edited infrequently; a CMS save busts this on demand.
export const revalidate = 3600;

export default async function ShippingPolicyPage() {
  const page = await getCmsPage("shipping");

  return (
    <div className="container-page py-10 md:py-14">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold md:text-4xl">
          {page?.title ?? "Shipping Policy"}
        </h1>
      </header>

      <section aria-label="Shipping Policy">
        {page ? (
          <Prose content={page.content} />
        ) : (
          <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
            Our full shipping policy will be available here shortly. For any
            questions about delivery, please contact us at {BRAND.supportEmail}.
          </p>
        )}
      </section>
    </div>
  );
}
