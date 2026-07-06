"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { ArrowLeft, MapPin, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatINR } from "@/lib/utils";
import { PAYMENT_STATUSES } from "@/lib/constants";
import { useSession } from "@/features/auth/session-context";
import { useAuthModal } from "@/features/auth/auth-modal-context";
import { getMyOrder } from "@/features/account/customer-data";
import { StatusTracker } from "@/features/orders/status-tracker";
import { OrderStatusBadge } from "@/features/orders/order-status-badge";
import { normalizeOrder } from "@/features/orders/normalize";
import type { Order } from "@/types";

const PAYMENT_LABELS: Record<(typeof PAYMENT_STATUSES)[number], string> = {
  created: "Awaiting payment",
  paid: "Paid",
  failed: "Payment failed",
  refunded: "Refunded",
};

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const orderId = params.id;
  const { user, loading } = useSession();
  const { openLogin } = useAuthModal();

  const [order, setOrder] = React.useState<Order | null>(null);
  const [status, setStatus] = React.useState<"loading" | "found" | "notfound">(
    "loading",
  );

  React.useEffect(() => {
    if (!user) {
      setStatus("notfound");
      return;
    }
    let active = true;
    setStatus("loading");
    getMyOrder(user.id, orderId)
      .then((found) => {
        if (!active) return;
        if (found) {
          setOrder(normalizeOrder(found));
          setStatus("found");
        } else {
          setStatus("notfound");
        }
      })
      .catch(() => {
        if (active) setStatus("notfound");
      });
    return () => {
      active = false;
    };
  }, [user, orderId]);

  if (loading || (user && status === "loading")) {
    return (
      <div className="container-page py-10">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-6 h-24 w-full rounded-xl" />
        <Skeleton className="mt-6 h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container-page flex min-h-[50vh] flex-col items-center justify-center py-16 text-center">
        <span className="mb-4 flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Package className="size-8" />
        </span>
        <h1 className="text-2xl font-semibold">Order details</h1>
        <p className="mt-2 max-w-sm text-base text-muted-foreground">
          Please log in to view this order.
        </p>
        <Button size="lg" className="mt-6" onClick={openLogin}>
          Login or Sign up
        </Button>
      </div>
    );
  }

  if (status === "notfound" || !order) {
    return (
      <div className="container-page flex min-h-[50vh] flex-col items-center justify-center py-16 text-center">
        <h1 className="text-2xl font-semibold">Order not found</h1>
        <p className="mt-2 max-w-sm text-base text-muted-foreground">
          We couldn&apos;t find this order in your account.
        </p>
        <Button asChild size="lg" className="mt-6">
          <Link href="/orders">Back to my orders</Link>
        </Button>
      </div>
    );
  }

  const addr = order.address;

  return (
    <div className="container-page py-10">
      <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2">
        <Link href="/orders">
          <ArrowLeft className="size-4" /> All orders
        </Link>
      </Button>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">{order.orderNo}</h1>
          <p className="mt-1 text-base text-muted-foreground">
            Placed on {formatDate(order.$createdAt)}
          </p>
        </div>
        <OrderStatusBadge status={order.status} className="text-base" />
      </div>

      {/* Status tracker */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Order status</CardTitle>
        </CardHeader>
        <CardContent>
          <StatusTracker status={order.status} />
        </CardContent>
      </Card>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {/* Items */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Items ({order.items.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {order.items.map((item, i) => (
              <div
                key={`${item.productId}-${item.size ?? ""}-${item.color ?? ""}-${i}`}
                className="flex gap-4"
              >
                <Link
                  href={`/product/${item.slug}`}
                  className="relative size-20 shrink-0 overflow-hidden rounded-lg border border-border bg-muted"
                >
                  <Image
                    src={item.image ?? "/placeholder.svg"}
                    alt={item.name}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </Link>
                <div className="flex flex-1 flex-col">
                  <Link
                    href={`/product/${item.slug}`}
                    className="text-base font-medium leading-snug hover:text-primary"
                  >
                    {item.name}
                  </Link>
                  <div className="mt-1 flex flex-wrap gap-2 text-sm text-muted-foreground">
                    {item.size && <span>Size: {item.size}</span>}
                    {item.color && <span>Colour: {item.color}</span>}
                    <span>Qty: {item.qty}</span>
                  </div>
                  <p className="mt-auto pt-1 text-base font-medium">
                    {formatINR(item.price * item.qty)}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Summary + address + payment */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Payment summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-base">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatINR(order.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping</span>
                <span>
                  {order.shipping > 0 ? formatINR(order.shipping) : "Free"}
                </span>
              </div>
              <Separator className="my-2" />
              <div className="flex justify-between text-lg font-semibold">
                <span>Total</span>
                <span>{formatINR(order.total)}</span>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-muted-foreground">Payment</span>
                <Badge
                  variant={
                    order.paymentStatus === "paid"
                      ? "success"
                      : order.paymentStatus === "failed"
                        ? "destructive"
                        : order.paymentStatus === "refunded"
                          ? "outline"
                          : "muted"
                  }
                >
                  {PAYMENT_LABELS[order.paymentStatus]}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center gap-3 space-y-0">
              <MapPin className="size-5 text-primary" />
              <CardTitle>Delivery address</CardTitle>
            </CardHeader>
            <CardContent>
              {addr && addr.fullName ? (
                <address className="not-italic text-base leading-relaxed">
                  <p className="font-medium">{addr.fullName}</p>
                  <p className="text-muted-foreground">
                    {addr.house}, {addr.area}
                    {addr.landmark ? `, ${addr.landmark}` : ""}
                  </p>
                  <p className="text-muted-foreground">
                    {addr.city}, {addr.state} — {addr.pincode}
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    Mobile: {addr.mobile}
                  </p>
                </address>
              ) : (
                <p className="text-base text-muted-foreground">
                  Address unavailable.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
