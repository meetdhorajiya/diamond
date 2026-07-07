import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, onWheel, ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        onWheel={(e) => {
          onWheel?.(e);
          // A focused number input changes its value on mouse-wheel scroll, so a
          // user scrolling the page can silently alter a typed number. Blur it on
          // wheel to prevent that. Applies to every number field via this shared
          // component.
          if (type === "number") e.currentTarget.blur();
        }}
        className={cn(
          "flex h-12 w-full rounded-lg border border-input bg-card px-4 py-2 text-base text-foreground shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
