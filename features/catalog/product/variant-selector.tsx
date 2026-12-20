"use client";

import { cn } from "@/lib/utils";

export interface VariantSelectorProps {
  sizes: string[];
  colors: string[];
  size?: string;
  color?: string;
  onSizeChange: (size: string) => void;
  onColorChange: (color: string) => void;
  disabled?: boolean;
}

/**
 * Controlled diamond specification pickers:
 * - sizes  -> Carat Weight options (e.g. "0.50 ct", "1.00 ct")
 * - colors -> Color & Clarity Grade options (e.g. "D - VVS1", "E - VVS2")
 */
export function VariantSelector({
  sizes,
  colors,
  size,
  color,
  onSizeChange,
  onColorChange,
  disabled = false,
}: VariantSelectorProps) {
  return (
    <div className="space-y-5">
      {sizes.length > 0 && (
        <div>
          <div className="mb-2 flex items-baseline gap-2">
            <span className="text-base font-medium">Carat Weight</span>
            {size && <span className="text-sm text-muted-foreground">Selected: {size}</span>}
          </div>
          <div role="radiogroup" aria-label="Carat Weight" className="flex flex-wrap gap-2">
            {sizes.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={size === s}
                disabled={disabled}
                onClick={() => onSizeChange(s)}
                className={cn(
                  "tap-target min-w-14 rounded-lg border-2 px-4 text-sm font-medium tracking-wide transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                  size === s
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "border-border bg-background text-foreground hover:border-gold hover:bg-gold/5",
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {colors.length > 0 && (
        <div>
          <div className="mb-2 flex items-baseline gap-2">
            <span className="text-base font-medium">Color &amp; Clarity Grade</span>
            {color && <span className="text-sm text-muted-foreground">Selected: {color}</span>}
          </div>
          <div role="radiogroup" aria-label="Color and Clarity Grade" className="flex flex-wrap gap-2">
            {colors.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={color === c}
                aria-label={c}
                title={c}
                disabled={disabled}
                onClick={() => onColorChange(c)}
                className={cn(
                  "tap-target rounded-lg border-2 px-3.5 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                  color === c
                    ? "border-gold bg-gold/15 text-foreground shadow-sm"
                    : "border-border bg-background text-foreground hover:border-gold/70 hover:bg-muted/40",
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
