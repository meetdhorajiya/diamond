import { Wrench } from "lucide-react";
import { BRAND } from "@/lib/constants";

/**
 * Full-screen "we'll be back soon" page shown to customers while the admin has
 * the storefront frozen (maintenance mode). Intentionally free of navigation -
 * there is nowhere for the customer to go until the store is back online.
 */
export function MaintenanceScreen({ message }: { message: string }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-background px-6 py-16 text-center">
      <span
        className="flex size-20 items-center justify-center rounded-full bg-primary/10 text-primary"
        aria-hidden="true"
      >
        <Wrench className="size-10" />
      </span>

      <div className="space-y-2">
        <p className="font-serif text-3xl font-semibold text-foreground">{BRAND.name}</p>
        <p className="text-sm uppercase tracking-widest text-muted-foreground">
          Temporarily unavailable
        </p>
      </div>

      <p className="max-w-md text-lg leading-relaxed text-foreground">{message}</p>

      <p className="text-base text-muted-foreground">
        Need help? Email us at{" "}
        <a
          href={`mailto:${BRAND.supportEmail}`}
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          {BRAND.supportEmail}
        </a>
      </p>
    </main>
  );
}
