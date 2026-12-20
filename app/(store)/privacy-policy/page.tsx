import type { Metadata } from "next";
import { getCmsPage } from "@/services/cms";
import { Prose } from "@/components/prose";
import { BRAND } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Demo collects, uses and protects your personal information when you acquire certified diamonds with us.",
  alternates: { canonical: "/privacy-policy" },
  openGraph: {
    title: `Privacy Policy - ${BRAND.name}`,
    description:
      "How Demo collects, uses and protects your personal information when you acquire certified diamonds with us.",
    url: `${BRAND.url}/privacy-policy`,
    type: "website",
  },
};

// ISR: CMS content is edited infrequently; a CMS save busts this on demand.
export const revalidate = 3600;

export default async function PrivacyPolicyPage() {
  const page = await getCmsPage("privacy");

  return (
    <div className="container-page py-10 md:py-14">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold md:text-4xl">
          {page?.title ?? "Privacy Policy"}
        </h1>
      </header>

      <section aria-label="Privacy Policy">
        {page ? (
          <Prose content={page.content} />
        ) : (
          <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
            Our full privacy policy will be available here shortly. For any
            questions about your data, please contact us at {BRAND.supportEmail}.
          </p>
        )}
      </section>
    </div>
  );
}
