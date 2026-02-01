"use client";

import React from "react";
import Link from "next/link";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-full font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-black focus:ring-[#227774] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary:
          "bg-gradient-to-r from-[#227774] to-[#1b5c59] text-black font-semibold shadow-[0_0_20px_rgba(34,119,116,0.35)] hover:shadow-[0_0_30px_rgba(34,119,116,0.5)] hover:brightness-110",
        secondary:
          "bg-zinc-900/70 text-zinc-100 border border-zinc-700 hover:bg-zinc-800/80 hover:border-zinc-600",
        ghost:
          "bg-transparent text-zinc-300 hover:bg-zinc-800/50 hover:text-zinc-100",
        outline:
          "border border-zinc-700 text-zinc-300 bg-transparent hover:border-[#227774] hover:text-[#227774]",
      },
      size: {
        sm: "h-8 px-4 text-xs",
        md: "h-10 px-6 text-sm",
        lg: "h-12 px-8 text-base",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface PubButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const PubButton = React.forwardRef<HTMLButtonElement, PubButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
PubButton.displayName = "PubButton";

export interface PubLinkButtonProps
  extends React.AnchorHTMLAttributes<HTMLAnchorElement>,
    VariantProps<typeof buttonVariants> {
  href: string;
}

const PubLinkButton = React.forwardRef<HTMLAnchorElement, PubLinkButtonProps>(
  ({ className, variant, size, href, children, ...props }, ref) => {
    return (
      <Link
        href={href}
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      >
        {children}
      </Link>
    );
  }
);
PubLinkButton.displayName = "PubLinkButton";

export { PubButton, PubLinkButton, buttonVariants };
