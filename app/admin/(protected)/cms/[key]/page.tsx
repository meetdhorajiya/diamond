import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { getCmsPage } from "@/services/cms";
import { appwriteServerEnabled } from "@/lib/env";
import { Badge } from "@/components/ui/badge";
import { CmsEditor } from "@/features/admin/cms-editor";

export const dynamic = "force-dynamic";

const VALID_KEYS = ["about", "contact", "privacy", "terms", "refund", "shipping"];

const LABELS: Record<string, string> = {
  about: "About Us",
  contact: "Contact",
  privacy: "Privacy Policy",
  terms: "Terms & Conditions",
  refund: "Refund Policy",
  shipping: "Shipping Policy",
};

export default async function AdminCmsEditorPage({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const { key } = await params;
  if (!VALID_KEYS.includes(key)) notFound();

  const page = await getCmsPage(key);
  const label = LABELS[key] ?? key;

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <Link
          href="/admin/cms"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to pages
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-serif text-3xl font-semibold">Edit: {label}</h1>
          {!appwriteServerEnabled && (
            <Badge variant="muted">Demo mode — saving is disabled</Badge>
          )}
        </div>
      </div>

      <CmsEditor
        pageKey={key}
        initialTitle={page?.title ?? label}
        initialContent={page?.content ?? ""}
        canSave={appwriteServerEnabled}
      />
    </div>
  );
}
