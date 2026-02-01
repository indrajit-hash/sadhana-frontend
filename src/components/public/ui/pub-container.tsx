import React from "react";
import { cn } from "@/lib/utils";

const sizeMap = {
  sm: "max-w-3xl",
  md: "max-w-5xl",
  lg: "max-w-[1450px]",
  full: "max-w-full",
} as const;

export interface PubContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: keyof typeof sizeMap;
}

function PubContainer({
  className,
  size = "lg",
  children,
  ...props
}: PubContainerProps) {
  return (
    <div
      className={cn("mx-auto w-full px-[15px]", sizeMap[size], className)}
      {...props}
    >
      {children}
    </div>
  );
}

export { PubContainer };
