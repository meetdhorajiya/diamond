import type { Metadata } from "next";
import Link from "next/link";
import { Mail } from "lucide-react";
import { getCmsPage } from "@/services/cms";
import { InstagramIcon } from "@/components/icons/social";
import { Prose } from "@/components/prose";
import { BRAND } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Contact Us",
  description: `Get in touch with the Demo gemology team. Email us at ${BRAND.supportEmail} or reach out on Instagram for certified diamond guidance.`,
  alternates: { canonical: "/contact" },
  openGraph: {
    title: `Contact Us - ${BRAND.name}`,
    description: `Get in touch with the Demo gemology team. Email us at ${BRAND.supportEmail} or reach out on Instagram.`,
    url: `${BRAND.url}/contact`,
    type: "website",
  },
};

// ISR: CMS content is edited infrequently; a CMS save busts this on demand.
export const revalidate = 3600;

export default async function ContactPage() {
  const page = await getCmsPage("contact");

  return (
    <div className="container-page py-10 md:py-14">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold md:text-4xl">
          {page?.title ?? "Contact Us"}
        </h1>
        <p className="mt-2 text-lg text-muted-foreground">
          We&rsquo;d love to hear from you.
        </p>
      </header>

      <div className="grid gap-10 lg:grid-cols-[1fr_auto] lg:gap-16">
        <section aria-label="Contact information">
          {page ? (
            <Prose content={page.content} />
          ) : (
            <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
              Have a question about an order, sizing or a product? Reach out
              using the details below and our team will get back to you.
            </p>
          )}
        </section>

        <aside
          aria-label="Ways to reach us"
          className="space-y-4 rounded-xl border border-border bg-card p-6 text-card-foreground lg:w-80"
        >
          <h2 className="text-xl font-semibold">Reach us</h2>

          <a
            href={`mailto:${BRAND.supportEmail}`}
            className="tap-target flex items-center gap-3 rounded-lg text-lg hover:text-primary"
          >
            <Mail className="size-6 shrink-0 text-primary" aria-hidden="true" />
            <span className="break-all">{BRAND.supportEmail}</span>
          </a>

          <Link
            href={BRAND.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="tap-target flex items-center gap-3 rounded-lg text-lg hover:text-primary"
          >
            <InstagramIcon
              className="size-6 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>Message us on Instagram</span>
          </Link>
        </aside>
      </div>
    </div>
  );
}
