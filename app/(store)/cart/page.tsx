"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Minus, Plus, Trash2, ShoppingBag, ArrowLeft, ArrowRight } from "lucide-react";
import { useCart, lineKey } from "@/features/cart/cart-store";
import { useAuthModal } from "@/features/auth/auth-modal-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Price } from "@/components/product/price";
import { formatINR } from "@/lib/utils";
import type { CartItem } from "@/types";

function useHasMounted(): boolean {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  return mounted;
}

function CartRow({ item }: { item: CartItem }) {
  const updateQty = useCart((s) => s.updateQty);
  const removeItem = useCart((s) => s.removeItem);
  const key = lineKey(item);

  return (
    <div className="flex gap-3 py-4 sm:gap-4">
      <Link
        href={`/product/${item.slug}`}
        className="relative size-24 shrink-0 overflow-hidden rounded-lg bg-muted sm:size-28"
      >
        <Image
          src={item.image ?? "/placeholder.svg"}
          alt={item.name}
          fill
          sizes="112px"
          className="object-cover"
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <Link
          href={`/product/${item.slug}`}
          className="line-clamp-2 text-base font-medium leading-snug hover:text-primary"
        >
          {item.name}
        </Link>
        {(item.size || item.color) && (
          <p className="text-sm text-muted-foreground">
            {[item.size, item.color].filter(Boolean).join(" · ")}
          </p>
        )}
        <Price price={item.price} size="sm" showBadge={false} />

        <div className="mt-1 flex items-center justify-between gap-2">
          <div className="flex items-center rounded-lg border border-border">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-11 w-11 rounded-r-none"
              aria-label={`Decrease quantity of ${item.name}`}
              disabled={item.qty <= 1}
              onClick={() => updateQty(key, item.qty - 1)}
            >
              <Minus className="size-4" />
            </Button>
            <span
              className="min-w-10 px-1 text-center text-base font-semibold tabular-nums"
              aria-live="polite"
            >
              {item.qty}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-11 w-11 rounded-l-none"
              aria-label={`Increase quantity of ${item.name}`}
              disabled={item.qty >= item.maxStock}
              onClick={() => updateQty(key, item.qty + 1)}
            >
              <Plus className="size-4" />
            </Button>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-destructive"
            aria-label={`Remove ${item.name} from cart`}
            onClick={() => removeItem(key)}
          >
            <Trash2 className="size-5" />
          </Button>
        </div>
        {item.qty >= item.maxStock && (
          <p className="text-sm text-muted-foreground">Maximum available quantity reached.</p>
        )}
      </div>

      <div className="hidden shrink-0 text-right sm:block">
        <p className="text-lg font-semibold tabular-nums">{formatINR(item.price * item.qty)}</p>
      </div>
    </div>
  );
}

export default function CartPage() {
  const mounted = useHasMounted();
  const router = useRouter();
  const { withAuth } = useAuthModal();
  const items = useCart((s) => s.items);
  const subtotal = useCart((s) => s.subtotal);
  const totalItems = useCart((s) => s.totalItems);

  const handleCheckout = React.useCallback(() => {
    withAuth(() => router.push("/checkout"));
  }, [withAuth, router]);

  // Avoid hydration mismatch: the cart is persisted client-side.
  if (!mounted) {
    return (
      <div className="container-page py-10">
        <div className="h-40 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container-page flex flex-col items-center py-16 text-center md:py-24">
        <div className="mb-6 flex size-20 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <ShoppingBag className="size-10" />
        </div>
        <h1 className="text-2xl font-semibold md:text-3xl">Your cart is empty</h1>
        <p className="mt-2 max-w-md text-base text-muted-foreground">
          Looks like you haven&apos;t added anything yet. Explore our collection and find something
          you love.
        </p>
        <Button asChild size="lg" className="mt-6">
          <Link href="/shop">
            Start Shopping <ArrowRight className="size-5" />
          </Link>
        </Button>
      </div>
    );
  }

  const amount = subtotal();
  const count = totalItems();

  return (
    <div className="container-page py-8 md:py-10">
      <h1 className="mb-6 text-2xl font-semibold md:text-3xl">
        Shopping Bag <span className="text-muted-foreground">({count})</span>
      </h1>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        {/* Line items */}
        <div>
          <Card>
            <CardContent className="divide-y divide-border p-4 sm:p-6">
              {items.map((item) => (
                <CartRow key={lineKey(item)} item={item} />
              ))}
            </CardContent>
          </Card>

          <div className="mt-4">
            <Button asChild variant="ghost" size="lg" className="px-2">
              <Link href="/shop">
                <ArrowLeft className="size-5" /> Continue Shopping
              </Link>
            </Button>
          </div>
        </div>

        {/* Summary */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between text-base">
                <span className="text-muted-foreground">
                  Subtotal ({count} {count === 1 ? "item" : "items"})
                </span>
                <span className="font-medium tabular-nums">{formatINR(amount)}</span>
              </div>
              <div className="flex items-center justify-between text-base">
                <span className="text-muted-foreground">Shipping</span>
                <span className="font-medium text-success">Free</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-lg font-semibold">Total</span>
                <span className="text-xl font-semibold tabular-nums">{formatINR(amount)}</span>
              </div>

              <Button type="button" size="lg" className="w-full" onClick={handleCheckout}>
                Proceed to Checkout <ArrowRight className="size-5" />
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                Secure payment · Free delivery across India
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
