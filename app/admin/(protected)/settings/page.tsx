import { Siren } from "lucide-react";

import { getSiteSettings } from "@/services/settings";
import { mongoEnabled } from "@/lib/env";
import { EmergencyFreezeControl } from "@/features/admin/emergency-freeze-control";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const settings = await getSiteSettings();

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="flex items-center gap-2 font-serif text-3xl font-semibold">
          <Siren className="size-7 text-destructive" aria-hidden="true" />
          Site Status
        </h1>
        <p className="mt-1 text-base text-muted-foreground">
          Emergency freeze. Take the storefront offline instantly during a technical
          issue — customers see a &ldquo;we&apos;ll be back soon&rdquo; page while you
          fix things.
        </p>
      </div>

      <EmergencyFreezeControl initial={settings} live={mongoEnabled} />
    </div>
  );
}
