"use client";

import { cn } from "@/lib/utils";

/** CSS colour hints for common fabric colour names → swatch backgrounds. */
const COLOR_SWATCHES: Record<string, string> = {
  ivory: "#f5f2e9",
  white: "#ffffff",
  black: "#1a1a1a",
  terracotta: "#9c5b3b",
  rust: "#b45309",
  sage: "#8a9a7b",
  green: "#4d7c4d",
  olive: "#6b7040",
  beige: "#e6d8c3",
  tan: "#d2b48c",
  brown: "#7b4a2b",
  mustard: "#d4a017",
  yellow: "#e3b505",
  navy: "#2a3b5c",
  blue: "#3b5b9c",
  teal: "#2f7d7d",
  pink: "#e6a8b8",
  rose: "#c26b7a",
  maroon: "#7b2d3b",
  red: "#b23a3a",
  grey: "#8a8a8a",
  gray: "#8a8a8a",
  charcoal: "#3a3a3a",
  peach: "#f2c9a8",
  lavender: "#b7a8d4",
  purple: "#6b4a8a",
  coral: "#e07a5f",
};

function swatchColor(name: string): string {
  return COLOR_SWATCHES[name.trim().toLowerCase()] ?? "#cccccc";
}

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
 * Controlled size + colour pickers. Sizes render as labelled buttons, colours
 * as swatch buttons with an accessible name. Selection is owned by the parent.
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
            <span className="text-base font-medium">Size</span>
            {size && <span className="text-sm text-muted-foreground">Selected: {size}</span>}
          </div>
          <div role="radiogroup" aria-label="Size" className="flex flex-wrap gap-2">
            {sizes.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={size === s}
                disabled={disabled}
                onClick={() => onSizeChange(s)}
                className={cn(
                  "tap-target min-w-12 rounded-lg border-2 px-4 text-base font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                  size === s
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-foreground hover:border-primary",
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
            <span className="text-base font-medium">Colour</span>
            {color && <span className="text-sm text-muted-foreground">Selected: {color}</span>}
          </div>
          <div role="radiogroup" aria-label="Colour" className="flex flex-wrap gap-3">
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
                  "tap-target flex size-12 items-center justify-center rounded-full border-2 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50",
                  color === c ? "border-primary scale-105" : "border-border hover:scale-105",
                )}
              >
                <span
                  className="size-8 rounded-full border border-black/10"
                  style={{ backgroundColor: swatchColor(c) }}
                  aria-hidden
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
