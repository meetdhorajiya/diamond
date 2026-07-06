import { discountPercent, effectivePrice, formatINR } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export function Price({
  price,
  discountPrice,
  size = "md",
  showBadge = true,
  className,
}: {
  price: number;
  discountPrice?: number | null;
  size?: "sm" | "md" | "lg";
  showBadge?: boolean;
  className?: string;
}) {
  const pct = discountPercent(price, discountPrice);
  const effective = effectivePrice(price, discountPrice);
  const text = size === "lg" ? "text-3xl" : size === "sm" ? "text-base" : "text-xl";

  return (
    <div className={cn("flex flex-wrap items-baseline gap-2", className)}>
      <span className={cn("font-semibold text-foreground", text)}>{formatINR(effective)}</span>
      {pct > 0 && (
        <>
          <span className="text-base text-muted-foreground line-through">{formatINR(price)}</span>
          {showBadge && (
            <Badge variant="gold" className="text-xs">
              {pct}% OFF
            </Badge>
          )}
        </>
      )}
    </div>
  );
}
