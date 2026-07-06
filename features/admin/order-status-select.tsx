"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { ORDER_STATUSES, ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/constants";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface OrderStatusSelectProps {
  orderId: string;
  currentStatus: OrderStatus;
}

/** Admin control to change an order's fulfilment status. */
export function OrderStatusSelect({ orderId, currentStatus }: OrderStatusSelectProps) {
  const router = useRouter();
  const [status, setStatus] = React.useState<OrderStatus>(currentStatus);
  const [saving, setSaving] = React.useState(false);

  async function handleChange(next: string) {
    const nextStatus = next as OrderStatus;
    const previous = status;
    setStatus(nextStatus);
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        setStatus(previous);
        toast.error("Could not update status. Please try again.");
        return;
      }
      toast.success(`Status set to ${ORDER_STATUS_LABELS[nextStatus]}.`);
      router.refresh();
    } catch {
      setStatus(previous);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-2">
      <Label htmlFor="order-status" className="flex items-center gap-2">
        Order status
        {saving && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden="true" />}
      </Label>
      <Select value={status} onValueChange={handleChange} disabled={saving}>
        <SelectTrigger id="order-status" className="w-full sm:w-64">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {ORDER_STATUSES.map((s) => (
            <SelectItem key={s} value={s}>
              {ORDER_STATUS_LABELS[s]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
