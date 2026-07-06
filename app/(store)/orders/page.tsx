"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronRight, Package, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatINR } from "@/lib/utils";
import { useSession } from "@/features/auth/session-context";
import { useAuthModal } from "@/features/auth/auth-modal-context";
import { getMyOrders } from "@/features/account/customer-data";
import { OrderStatusBadge } from "@/features/orders/order-status-badge";
import { normalizeOrder } from "@/features/orders/normalize";
import type { Order } from "@/types";

export default function OrdersPage() {
  const { user, loading } = useSession();
  const { openLogin } = useAuthModal();

  const [orders, setOrders] = React.useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = React.useState(true);

  React.useEffect(() => {
    if (!user) {
      setOrdersLoading(false);
      return;
    }
    let active = true;
    setOrdersLoading(true);
    getMyOrders(user.id)
      .then((list) => {
        if (!active) return;
        // Only paid orders belong in history; a "created" order was never paid.
        const paid = list
          .map(normalizeOrder)
          .filter((o) => o.paymentStatus !== "created");
        setOrders(paid);
      })
      .catch(() => {
        if (active) setOrders([]);
      })
      .finally(() => {
        if (active) setOrdersLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  if (loading) {
    return (
      <div className="container-page py-10">
        <Skeleton className="h-9 w-40" />
        <div className="mt-8 space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container-page flex min-h-[50vh] flex-col items-center justify-center py-16 text-center">
        <span className="mb-4 flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Package className="size-8" />
        </span>
        <h1 className="text-2xl font-semibold">Your orders</h1>
        <p className="mt-2 max-w-sm text-base text-muted-foreground">
          Please log in to see your order history.
        </p>
        <Button size="lg" className="mt-6" onClick={openLogin}>
          Login or Sign up
        </Button>
      </div>
    );
  }

  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-semibold">My Orders</h1>

      {ordersLoading ? (
        <div className="mt-8 space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-border bg-card py-16 text-center">
          <span className="mb-4 flex size-16 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <ShoppingBag className="size-8" />
          </span>
          <p className="text-xl font-semibold">No orders yet</p>
          <p className="mt-2 max-w-sm text-base text-muted-foreground">
            When you place an order, it will show up here.
          </p>
          <Button asChild size="lg" className="mt-6">
            <Link href="/shop">Start shopping</Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {orders.map((order) => (
            <li key={order.$id}>
              <Link
                href={`/orders/${order.$id}`}
                className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={`View order ${order.orderNo}`}
              >
                <Card className="transition-shadow hover:shadow-md">
                  <CardContent className="flex flex-col gap-4 p-4 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-lg font-semibold">
                          {order.orderNo}
                        </p>
                        <p className="text-base text-muted-foreground">
                          Placed on {formatDate(order.$createdAt)}
                        </p>
                      </div>
                      <OrderStatusBadge status={order.status} />
                    </div>

                    <div className="flex items-center justify-between gap-4">
                      <div className="flex -space-x-2">
                        {order.items.slice(0, 4).map((item, i) => (
                          <span
                            key={`${item.productId}-${item.size ?? ""}-${item.color ?? ""}-${i}`}
                            className="relative size-14 overflow-hidden rounded-lg border-2 border-card bg-muted"
                          >
                            <Image
                              src={item.image ?? "/placeholder.svg"}
                              alt={item.name}
                              fill
                              sizes="56px"
                              className="object-cover"
                            />
                          </span>
                        ))}
                        {order.items.length > 4 && (
                          <span className="flex size-14 items-center justify-center rounded-lg border-2 border-card bg-muted text-sm font-medium text-muted-foreground">
                            +{order.items.length - 4}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-right">
                        <div>
                          <p className="text-sm text-muted-foreground">Total</p>
                          <p className="text-lg font-semibold">
                            {formatINR(order.total)}
                          </p>
                        </div>
                        <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
