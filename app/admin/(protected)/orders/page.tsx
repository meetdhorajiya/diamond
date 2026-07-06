import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { adminListOrders } from "@/lib/admin/data";
import { formatINR, formatDate } from "@/lib/utils";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

const STATUS_VARIANT: Record<OrderStatus, "success" | "muted" | "secondary" | "gold" | "destructive"> = {
  pending: "muted",
  confirmed: "secondary",
  packed: "secondary",
  shipped: "gold",
  delivered: "success",
  cancelled: "destructive",
  refunded: "destructive",
};

export default async function AdminOrdersPage() {
  const orders = await adminListOrders();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold">Orders</h1>
        <p className="mt-1 text-base text-muted-foreground">
          {orders.length} {orders.length === 1 ? "order" : "orders"}
        </p>
      </div>

      {orders.length === 0 ? (
        <Card>
          <CardContent className="py-14 text-center">
            <p className="text-lg font-medium">No orders yet</p>
            <p className="mt-1 text-base text-muted-foreground">
              Orders will appear here once customers check out.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-border text-sm text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Order</th>
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Total</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">
                      <span className="sr-only">View</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.$id} className="border-b border-border last:border-0 hover:bg-muted/40">
                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/orders/${o.$id}`}
                          className="font-medium text-primary hover:underline"
                        >
                          {o.orderNo}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <span className="block text-base">{o.address?.fullName ?? "—"}</span>
                        <span className="block text-sm text-muted-foreground">
                          {o.address?.mobile ?? ""}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-base text-muted-foreground">
                        {formatDate(o.$createdAt)}
                      </td>
                      <td className="px-4 py-3 font-medium">{formatINR(o.total)}</td>
                      <td className="px-4 py-3">
                        <Badge variant={STATUS_VARIANT[o.status]}>
                          {ORDER_STATUS_LABELS[o.status]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/admin/orders/${o.$id}`}
                          aria-label={`View order ${o.orderNo}`}
                          className="inline-flex text-muted-foreground hover:text-foreground"
                        >
                          <ChevronRight className="size-5" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
