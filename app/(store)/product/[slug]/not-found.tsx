import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/layout/section";

export default function ProductNotFound() {
  return (
    <Section className="flex flex-col items-center gap-6 text-center">
      <PackageSearch className="size-16 text-muted-foreground" aria-hidden />
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold md:text-3xl">We couldn&apos;t find that product</h1>
        <p className="mx-auto max-w-md text-lg text-muted-foreground">
          It may have sold out or been moved. Explore our latest collection instead.
        </p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button asChild size="lg">
          <Link href="/shop">Browse the shop</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/">Go home</Link>
        </Button>
      </div>
    </Section>
  );
}
