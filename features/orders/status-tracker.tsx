"use client";

import { Check, PackageX, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ORDER_STATUS_LABELS,
  ORDER_TRACK_FLOW,
  type OrderStatus,
} from "@/lib/constants";

/**
 * Visual stepper across the normal order lifecycle
 * (Pending → Confirmed → Packed → Shipped → Delivered).
 * Cancelled and Refunded orders fall outside the flow and get a distinct notice.
 */
export function StatusTracker({ status }: { status: OrderStatus }) {
  if (status === "cancelled" || status === "refunded") {
    const isCancelled = status === "cancelled";
    const Icon = isCancelled ? PackageX : RotateCcw;
    return (
      <div
        className={cn(
          "flex items-center gap-4 rounded-xl border p-4",
          isCancelled
            ? "border-destructive/30 bg-destructive/5"
            : "border-border bg-muted/40",
        )}
        role="status"
      >
        <span
          className={cn(
            "flex size-12 shrink-0 items-center justify-center rounded-full",
            isCancelled
              ? "bg-destructive/10 text-destructive"
              : "bg-muted text-muted-foreground",
          )}
          aria-hidden
        >
          <Icon className="size-6" />
        </span>
        <div>
          <p className="text-lg font-semibold">{ORDER_STATUS_LABELS[status]}</p>
          <p className="text-base text-muted-foreground">
            {isCancelled
              ? "This order was cancelled."
              : "This order has been refunded."}
          </p>
        </div>
      </div>
    );
  }

  const currentIndex = ORDER_TRACK_FLOW.indexOf(status);

  return (
    <ol className="flex flex-col gap-0 md:flex-row md:gap-0" aria-label="Order progress">
      {ORDER_TRACK_FLOW.map((step, index) => {
        const isDone = index < currentIndex;
        const isCurrent = index === currentIndex;
        const isReached = index <= currentIndex;
        const isLast = index === ORDER_TRACK_FLOW.length - 1;

        return (
          <li
            key={step}
            className="relative flex flex-1 items-start gap-3 md:flex-col md:items-center md:gap-2 md:text-center"
            aria-current={isCurrent ? "step" : undefined}
          >
            {/* Connector line (between this node and the next) */}
            {!isLast && (
              <span
                aria-hidden
                className={cn(
                  // vertical on mobile, horizontal on desktop
                  "absolute left-5 top-11 h-[calc(100%-1.5rem)] w-0.5 md:left-auto md:top-5 md:h-0.5 md:w-full md:translate-x-1/2",
                  index < currentIndex ? "bg-primary" : "bg-border",
                )}
              />
            )}

            <span
              className={cn(
                "relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full border-2 text-base font-semibold transition-colors",
                isDone && "border-primary bg-primary text-primary-foreground",
                isCurrent && "border-primary bg-primary/10 text-primary",
                !isReached && "border-border bg-card text-muted-foreground",
              )}
              aria-hidden
            >
              {isDone ? <Check className="size-5" /> : index + 1}
            </span>

            <div className="pt-1.5 md:pt-0">
              <p
                className={cn(
                  "text-base font-medium leading-tight md:pb-6",
                  isReached ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {ORDER_STATUS_LABELS[step]}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
