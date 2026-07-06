import { BRAND } from "@/lib/constants";

/**
 * Emits schema.org Organization structured data (JSON-LD) for Tebha.
 * Server-safe. Not wired into the root layout by design — include it on the
 * home page (e.g. render <OrgJsonLd /> once in app/(store)/page.tsx) so the
 * Organization appears once, on the site's canonical entry point.
 */
export function OrgJsonLd() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: BRAND.name,
    legalName: BRAND.legalName,
    url: BRAND.url,
    logo: `${BRAND.url}/logo.png`,
    description: BRAND.description,
    email: BRAND.supportEmail,
    foundingDate: "2023",
    sameAs: [BRAND.instagram],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
