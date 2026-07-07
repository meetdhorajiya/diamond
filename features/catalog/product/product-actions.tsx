"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { VariantSelector } from "@/features/catalog/product/variant-selector";
import { useCart } from "@/features/cart/cart-store";
import { useAuthModal } from "@/features/auth/auth-modal-context";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
import { effectivePrice } from "@/lib/utils";
import type { CartItem, Product } from "@/types";

/**
 * Interactive buy box: variant selection, quantity stepper, Add to Cart and
 * Buy Now. Renders a sticky bottom bar on mobile (above the mobile nav) so the
 * primary action is always reachable. Respects stock levels.
 */
export function ProductActions({ product }: { product: Product }) {
  const router = useRouter();
  const addItem = useCart((s) => s.addItem);
  const { withAuth } = useAuthModal();

  const outOfStock = product.stock <= 0;
  const lowStock = !outOfStock && product.stock < LOW_STOCK_THRESHOLD;
  const price = effectivePrice(product.price, product.discountPrice);

  const [size, setSize] = React.useState<string | undefined>(
    product.sizes.length === 1 ? product.sizes[0] : undefined,
  );
  const [color, setColor] = React.useState<string | undefined>(
    product.colors.length === 1 ? product.colors[0] : undefined,
  );
  const [qty, setQty] = React.useState(1);

  const needsSize = product.sizes.length > 0 && !size;
  const needsColor = product.colors.length > 0 && !color;

  function buildItem(): CartItem | null {
    if (outOfStock) return null;
    if (needsSize) {
      toast.error("Please select a size");
      return null;
    }
    if (needsColor) {
      toast.error("Please select a colour");
      return null;
    }
    return {
      productId: product.$id,
      name: product.name,
      slug: product.slug,
      image: product.images[0],
      price,
      size,
      color,
      qty: Math.min(qty, product.stock),
      maxStock: product.stock,
    };
  }

  function handleAddToCart(): boolean {
    const item = buildItem();
    if (!item) return false;
    addItem(item);
    toast.success(`${product.name} added to cart`);
    return true;
  }

  function handleBuyNow() {
    if (!handleAddToCart()) return;
    withAuth(() => router.push("/checkout"));
  }

  const decDisabled = qty <= 1;
  const incDisabled = qty >= product.stock;

  return (
    <div className="space-y-6">
      <VariantSelector
        sizes={product.sizes}
        colors={product.colors}
        size={size}
        color={color}
        onSizeChange={setSize}
        onColorChange={setColor}
        disabled={outOfStock}
      />

      {/* Stock state */}
      {outOfStock ? (
        <p className="text-lg font-semibold text-destructive">Out of stock</p>
      ) : lowStock ? (
        <p className="text-base font-medium text-destructive">
          Hurry, only {product.stock} left in stock
        </p>
      ) : (
        <p className="text-base font-medium text-success">In stock</p>
      )}

      {/* Quantity + desktop actions */}
      {!outOfStock && (
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <span className="text-base font-medium">Quantity</span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Decrease quantity"
                disabled={decDisabled}
                onClick={() => setQty((q) => Math.max(1, q - 1))}
              >
                <Minus />
              </Button>
              <span
                aria-live="polite"
                className="w-10 text-center text-lg font-semibold tabular-nums"
              >
                {qty}
              </span>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Increase quantity"
                disabled={incDisabled}
                onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
              >
                <Plus />
              </Button>
            </div>
          </div>

          {/* Desktop/tablet actions. On mobile these live in the sticky bar below. */}
          <div className="hidden gap-3 md:flex">
            <Button
              type="button"
              size="lg"
              variant="outline"
              className="flex-1"
              onClick={handleAddToCart}
            >
              <ShoppingBag /> Add to Cart
            </Button>
            <Button type="button" size="lg" className="flex-1" onClick={handleBuyNow}>
              Buy Now
            </Button>
          </div>
        </div>
      )}

      {/* Sticky mobile buy bar - sits above the fixed mobile nav plus the device
          safe area (see --bottom-safe). Buttons use tighter padding and min-w-0
          so the two of them always fit the phone width without overflowing. */}
      <div className="fixed inset-x-0 bottom-[var(--bottom-safe)] z-30 border-t border-border bg-background/95 p-3 backdrop-blur md:hidden">
        <div className="flex items-center gap-2">
          {outOfStock ? (
            <Button type="button" size="lg" disabled className="min-w-0 flex-1">
              Out of Stock
            </Button>
          ) : (
            <>
              <Button
                type="button"
                size="lg"
                variant="outline"
                className="min-w-0 flex-1 px-3 text-base"
                onClick={handleAddToCart}
              >
                <ShoppingBag /> Add to Cart
              </Button>
              <Button
                type="button"
                size="lg"
                className="min-w-0 flex-1 px-3 text-base"
                onClick={handleBuyNow}
              >
                Buy Now
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
