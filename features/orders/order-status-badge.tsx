import { Badge, type BadgeProps } from "@/components/ui/badge";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/constants";

/** Map an order status to a themed Badge variant. */
const STATUS_VARIANT: Record<OrderStatus, NonNullable<BadgeProps["variant"]>> = {
  pending: "muted",
  confirmed: "secondary",
  packed: "secondary",
  shipped: "default",
  delivered: "success",
  cancelled: "destructive",
  refunded: "outline",
};

export function OrderStatusBadge({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  return (
    <Badge variant={STATUS_VARIANT[status]} className={className}>
      {ORDER_STATUS_LABELS[status]}
    </Badge>
  );
}
