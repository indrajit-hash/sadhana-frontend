import React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-3 py-1 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default:
          "bg-zinc-900/70 text-zinc-300 border border-zinc-700",
        outline:
          "bg-white/5 text-zinc-300 border border-zinc-700",
        glow:
          "bg-[rgba(34,119,116,0.12)] text-[#227774] border border-[rgba(34,119,116,0.2)] shadow-[0_0_20px_rgba(34,119,116,0.2)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface PubBadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function PubBadge({ className, variant, ...props }: PubBadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant, className }))} {...props} />
  );
}

export { PubBadge, badgeVariants };
