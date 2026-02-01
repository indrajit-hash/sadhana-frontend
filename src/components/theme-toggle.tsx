"use client";

import { Sun, Moon, Monitor } from "lucide-react";
import { useTheme } from "@/lib/theme-context";
import { cn } from "@/lib/utils";

/**
 * Compact 3-way toggle: Dark / System / Light
 * Used in both dashboard sidebar and public site header.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();

  const options = [
    { value: "dark" as const, icon: Moon, label: "Dark" },
    { value: "system" as const, icon: Monitor, label: "System" },
    { value: "light" as const, icon: Sun, label: "Light" },
  ];

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-lg p-0.5",
        "bg-[var(--muted,var(--pub-border,#1e2628))]",
        className,
      )}
    >
      {options.map(({ value, icon: Icon, label }) => (
        <button
          key={value}
          onClick={() => setTheme(value)}
          title={label}
          className={cn(
            "flex h-7 w-7 items-center justify-center rounded-md transition-colors",
            theme === value
              ? "bg-[var(--background,var(--pub-bg))] text-[var(--foreground,var(--pub-fg))] shadow-sm"
              : "text-[var(--muted-foreground,var(--pub-fg-muted,#8a9199))] hover:text-[var(--foreground,var(--pub-fg))]",
          )}
        >
          <Icon className="h-3.5 w-3.5" />
        </button>
      ))}
    </div>
  );
}
