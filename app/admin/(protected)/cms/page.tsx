import Link from "next/link";
import { FileText, ChevronRight } from "lucide-react";

import { getCmsPage } from "@/services/cms";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

const CMS_PAGES: { key: string; label: string; hint: string }[] = [
  { key: "about", label: "About Us", hint: "Your brand story" },
  { key: "contact", label: "Contact", hint: "How customers reach you" },
  { key: "privacy", label: "Privacy Policy", hint: "How you handle customer data" },
  { key: "terms", label: "Terms & Conditions", hint: "Rules for using the store" },
  { key: "refund", label: "Refund Policy", hint: "Returns and refunds" },
  { key: "shipping", label: "Shipping Policy", hint: "Delivery timelines and charges" },
];

export default async function AdminCmsPage() {
  const pages = await Promise.all(
    CMS_PAGES.map(async (p) => ({
      ...p,
      title: (await getCmsPage(p.key))?.title ?? p.label,
    })),
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 font-serif text-3xl font-semibold">
          <FileText className="size-7 text-primary" aria-hidden="true" />
          Website Pages
        </h1>
        <p className="mt-1 text-base text-muted-foreground">
          Edit the text on your information pages. Choose a page to update it.
        </p>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2">
        {pages.map((page) => (
          <li key={page.key}>
            <Link
              href={`/admin/cms/${page.key}`}
              className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Card className="transition-colors hover:border-primary">
                <CardContent className="flex items-center gap-4 py-5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-lg font-medium text-foreground">
                      {page.label}
                    </p>
                    <p className="truncate text-sm text-muted-foreground">
                      {page.hint}
                    </p>
                  </div>
                  <ChevronRight
                    className="size-6 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                </CardContent>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
