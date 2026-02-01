import React from "react";
import { cn } from "@/lib/utils";

type PubBadgeVariant = "default" | "outline" | "glow";

const baseClasses =
  "inline-flex items-center rounded-full px-3 py-1 text-xs font-medium transition-colors";

function variantStyle(variant: PubBadgeVariant): React.CSSProperties {
  switch (variant) {
    case "default":
      return {
        backgroundColor: "var(--pub-surface)",
        color: "var(--pub-fg-muted)",
        border: "1px solid var(--pub-border)",
      };
    case "outline":
      return {
        backgroundColor: "transparent",
        color: "var(--pub-fg-muted)",
        border: "1px solid var(--pub-border)",
      };
    case "glow":
      return {
        backgroundColor: "var(--pub-accent-soft)",
        color: "var(--pub-accent)",
        border: "1px solid var(--pub-accent-glow)",
        boxShadow: "0 0 20px var(--pub-accent-glow)",
      };
  }
}

export interface PubBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: PubBadgeVariant;
}

function PubBadge({
  className,
  variant = "default",
  style,
  ...props
}: PubBadgeProps) {
  return (
    <span
      className={cn(baseClasses, className)}
      style={{ ...variantStyle(variant), ...style }}
      {...props}
    />
  );
}

export { PubBadge };
