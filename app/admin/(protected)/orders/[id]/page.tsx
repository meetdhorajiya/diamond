import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { adminGetOrder } from "@/lib/admin/data";
import { formatINR, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { OrderStatusSelect } from "@/features/admin/order-status-select";

export const dynamic = "force-dynamic";

const PAYMENT_VARIANT: Record<string, "success" | "muted" | "destructive"> = {
  paid: "success",
  created: "muted",
  failed: "destructive",
  refunded: "destructive",
};

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await adminGetOrder(id);

  if (!order) notFound();

  const addr = order.address;

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2">
          <Link href="/admin/orders">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to orders
          </Link>
        </Button>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-serif text-3xl font-semibold">{order.orderNo}</h1>
          <Badge variant={PAYMENT_VARIANT[order.paymentStatus] ?? "muted"} className="capitalize">
            {order.paymentStatus}
          </Badge>
        </div>
        <p className="mt-1 text-base text-muted-foreground">
          Placed on {formatDate(order.$createdAt)}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Items</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {order.items.map((item, i) => (
                <div key={`${item.productId}-${i}`} className="flex gap-4">
                  <div className="relative size-16 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        sizes="64px"
                        className="object-cover"
                        unoptimized
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {[item.size, item.color].filter(Boolean).join(" · ")}
                      {item.size || item.color ? " · " : ""}Qty {item.qty}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-medium">{formatINR(item.price * item.qty)}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatINR(item.price)} each
                    </p>
                  </div>
                </div>
              ))}

              <Separator />

              <dl className="space-y-2 text-base">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Subtotal</dt>
                  <dd>{formatINR(order.subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Shipping</dt>
                  <dd>{order.shipping === 0 ? "Free" : formatINR(order.shipping)}</dd>
                </div>
                <div className="flex justify-between text-lg font-semibold">
                  <dt>Total</dt>
                  <dd>{formatINR(order.total)}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Fulfilment</CardTitle>
            </CardHeader>
            <CardContent>
              <OrderStatusSelect orderId={order.$id} currentStatus={order.status} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Delivery address</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-base">
              <p className="font-medium">{addr?.fullName}</p>
              <p className="text-muted-foreground">{addr?.mobile}</p>
              <address className="not-italic text-muted-foreground">
                {addr?.house}
                {addr?.area ? `, ${addr.area}` : ""}
                {addr?.landmark ? `, ${addr.landmark}` : ""}
                <br />
                {addr?.city}
                {addr?.state ? `, ${addr.state}` : ""} {addr?.pincode}
              </address>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Payment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Status</span>
                <span className="capitalize">{order.paymentStatus}</span>
              </div>
              {order.razorpayOrderId ? (
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">Razorpay order</span>
                  <span className="truncate font-mono text-xs">{order.razorpayOrderId}</span>
                </div>
              ) : null}
              {order.razorpayPaymentId ? (
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">Payment id</span>
                  <span className="truncate font-mono text-xs">{order.razorpayPaymentId}</span>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
