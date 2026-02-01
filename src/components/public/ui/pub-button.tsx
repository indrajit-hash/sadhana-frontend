"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type PubButtonVariant = "primary" | "secondary" | "ghost" | "outline";
type PubButtonSize = "sm" | "md" | "lg";

const baseClasses =
  "inline-flex items-center justify-center rounded-full font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:pointer-events-none disabled:opacity-50";

const sizeClasses: Record<PubButtonSize, string> = {
  sm: "h-8 px-4 text-xs",
  md: "h-10 px-6 text-sm",
  lg: "h-12 px-8 text-base",
};

function variantStyle(variant: PubButtonVariant): React.CSSProperties {
  switch (variant) {
    case "primary":
      return {
        background: `linear-gradient(to right, var(--pub-accent), var(--pub-accent-strong))`,
        color: "var(--pub-accent-fg)",
        fontWeight: 600,
        boxShadow: `0 0 20px var(--pub-accent-glow)`,
      };
    case "secondary":
      return {
        backgroundColor: "var(--pub-surface)",
        color: "var(--pub-fg)",
        border: "1px solid var(--pub-border)",
      };
    case "ghost":
      return {
        backgroundColor: "transparent",
        color: "var(--pub-fg-muted)",
      };
    case "outline":
      return {
        backgroundColor: "transparent",
        color: "var(--pub-fg-muted)",
        border: "1px solid var(--pub-border)",
      };
  }
}

export interface PubButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: PubButtonVariant;
  size?: PubButtonSize;
}

const PubButton = React.forwardRef<HTMLButtonElement, PubButtonProps>(
  ({ className, variant = "primary", size = "md", style, ...props }, ref) => {
    return (
      <button
        className={cn(baseClasses, sizeClasses[size], className)}
        style={{ ...variantStyle(variant), ...style }}
        ref={ref}
        {...props}
      />
    );
  }
);
PubButton.displayName = "PubButton";

export interface PubLinkButtonProps
  extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  variant?: PubButtonVariant;
  size?: PubButtonSize;
}

const PubLinkButton = React.forwardRef<HTMLAnchorElement, PubLinkButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      href,
      children,
      style,
      ...props
    },
    ref,
  ) => {
    return (
      <Link
        href={href}
        ref={ref}
        className={cn(baseClasses, sizeClasses[size], className)}
        style={{ ...variantStyle(variant), ...style }}
        {...props}
      >
        {children}
      </Link>
    );
  },
);
PubLinkButton.displayName = "PubLinkButton";

export { PubButton, PubLinkButton };
