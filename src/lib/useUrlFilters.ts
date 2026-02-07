"use client";

import { useEffect, useRef, useCallback } from "react";

/**
 * Serializes filter state to URL search params and restores on popstate (back/forward).
 *
 * Usage:
 *   const { writeFilters, readFilters } = useUrlFilters(onPopState);
 *
 * - Call writeFilters(filters) whenever filter state changes (uses replaceState, no history entry)
 * - readFilters() returns current URL params as a record — call once on mount to initialize state
 * - onPopState callback fires on browser back/forward with the restored params
 */

type FilterRecord = Record<string, string>;

export function useUrlFilters(onPopState: (params: FilterRecord) => void) {
  const onPopStateRef = useRef(onPopState);
  onPopStateRef.current = onPopState;
  const initialized = useRef(false);

  // Listen for back/forward navigation
  useEffect(() => {
    const handler = () => {
      const params = Object.fromEntries(new URLSearchParams(window.location.search));
      onPopStateRef.current(params);
    };
    window.addEventListener("popstate", handler);
    return () => window.removeEventListener("popstate", handler);
  }, []);

  // Read current URL params (call once on mount)
  const readFilters = useCallback((): FilterRecord => {
    return Object.fromEntries(new URLSearchParams(window.location.search));
  }, []);

  // Write filters to URL without creating a history entry.
  // On FIRST call, uses pushState so the filtered URL becomes a distinct history entry
  // that back-button can return to. Subsequent calls use replaceState to avoid flooding history.
  const writeFilters = useCallback((filters: FilterRecord) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value !== "" && value !== undefined && value !== null) {
        params.set(key, value);
      }
    }
    const search = params.toString();
    const url = search ? `${window.location.pathname}?${search}` : window.location.pathname;

    if (!initialized.current) {
      // First filter action: push so there's a history entry to come back to
      initialized.current = true;
      window.history.pushState(null, "", url);
    } else {
      window.history.replaceState(null, "", url);
    }
  }, []);

  return { readFilters, writeFilters };
}

// --- Serialization helpers ---

export function serializeStringArray(arr: string[]): string {
  return arr.join(",");
}

export function deserializeStringArray(s: string | undefined): string[] {
  if (!s) return [];
  return s.split(",").filter(Boolean);
}

export function serializeNumberArray(arr: number[]): string {
  return arr.join(",");
}

export function deserializeNumberArray(s: string | undefined): number[] {
  if (!s) return [];
  return s.split(",").map(Number).filter((n) => !isNaN(n));
}

export function serializeBooleanOrNull(v: boolean | null): string {
  if (v === null) return "";
  return v ? "true" : "false";
}

export function deserializeBooleanOrNull(s: string | undefined): boolean | null {
  if (s === "true") return true;
  if (s === "false") return false;
  return null;
}
