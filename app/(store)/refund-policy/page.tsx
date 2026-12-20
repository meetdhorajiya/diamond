import type { Metadata } from "next";
import { getCmsPage } from "@/services/cms";
import { Prose } from "@/components/prose";
import { BRAND } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Refund & Return Policy",
  description:
    "Demo's refund and return policy for certified loose diamonds: how to request a return and when you can expect your refund.",
  alternates: { canonical: "/refund-policy" },
  openGraph: {
    title: `Refund & Return Policy - ${BRAND.name}`,
    description:
      "Demo's refund and return policy for certified loose diamonds: how to request a return and when you can expect your refund.",
    url: `${BRAND.url}/refund-policy`,
    type: "website",
  },
};

// ISR: CMS content is edited infrequently; a CMS save busts this on demand.
export const revalidate = 3600;

export default async function RefundPolicyPage() {
  const page = await getCmsPage("refund");

  return (
    <div className="container-page py-10 md:py-14">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold md:text-4xl">
          {page?.title ?? "Refund & Return Policy"}
        </h1>
      </header>

      <section aria-label="Refund and Return Policy">
        {page ? (
          <Prose content={page.content} />
        ) : (
          <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
            Our full refund and return policy will be available here shortly.
            For any questions, please contact us at {BRAND.supportEmail}.
          </p>
        )}
      </section>
    </div>
  );
}
