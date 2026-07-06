"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Package, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

function SuccessContent() {
  const params = useSearchParams();
  const orderNo = params.get("order");

  return (
    <div className="container-page flex flex-col items-center py-16 text-center md:py-24">
      <div className="mb-6 flex size-20 items-center justify-center rounded-full bg-success/15 text-success">
        <CheckCircle2 className="size-12" />
      </div>

      <h1 className="text-2xl font-semibold md:text-3xl">Thank you for your order!</h1>
      <p className="mt-2 max-w-md text-base text-muted-foreground">
        Your payment was successful and your order is confirmed. We&apos;ll send you updates as it
        makes its way to you.
      </p>

      {orderNo && (
        <Card className="mt-6 w-full max-w-sm">
          <CardContent className="flex items-center justify-center gap-3 py-5">
            <Package className="size-6 text-primary" />
            <div className="text-left">
              <p className="text-sm text-muted-foreground">Order number</p>
              <p className="text-lg font-semibold tracking-wide">{orderNo}</p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="mt-8 flex w-full max-w-sm flex-col gap-3 sm:flex-row">
        <Button asChild size="lg" className="w-full">
          <Link href="/orders">
            <Package className="size-5" /> View My Orders
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline" className="w-full">
          <Link href="/shop">
            <ShoppingBag className="size-5" /> Continue Shopping
          </Link>
        </Button>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <React.Suspense
      fallback={
        <div className="container-page py-16">
          <div className="mx-auto h-40 max-w-md animate-pulse rounded-xl bg-muted" />
        </div>
      }
    >
      <SuccessContent />
    </React.Suspense>
  );
}
