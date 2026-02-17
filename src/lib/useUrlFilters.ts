"use client";

import { useEffect, useRef, useCallback } from "react";

/**
 * Syncs filter state to URL search params via replaceState and restores on popstate.
 *
 * Usage:
 *   const { writeFilters } = useUrlFilters(onPopState);
 *
 * - Call writeFilters(filters) whenever filter state changes (replaceState, no new history entry)
 * - onPopState callback fires on browser back/forward with the restored params
 */

type FilterRecord = Record<string, string>;

export function useUrlFilters(onPopState: (params: FilterRecord) => void) {
  const onPopStateRef = useRef(onPopState);
  onPopStateRef.current = onPopState;
  // Listen for back/forward navigation
  useEffect(() => {
    const handler = () => {
      const params = Object.fromEntries(new URLSearchParams(window.location.search));
      onPopStateRef.current(params);
    };
    window.addEventListener("popstate", handler);
    return () => window.removeEventListener("popstate", handler);
  }, []);

  // Write filters to URL by updating the current history entry.
  // Always uses replaceState (never pushState) to avoid creating entries that
  // lack Next.js internal routing state — pushState(null, ...) breaks App Router
  // back/forward because Next.js doesn't recognize entries with null state.
  const writeFilters = useCallback((filters: FilterRecord) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value !== "" && value !== undefined && value !== null) {
        params.set(key, value);
      }
    }
    const search = params.toString();
    const url = search ? `${window.location.pathname}?${search}` : window.location.pathname;

    // Preserve window.history.state so Next.js recognizes this entry on popstate
    window.history.replaceState(window.history.state, "", url);
  }, []);

  return { writeFilters };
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

/**
 * Converts a saved list's JSONB filters object into a URL search string.
 * Used by the sidebar to build links like `/candidates?status=X&sourcer=Y`.
 */
export function filtersToSearchParams(filters: Record<string, unknown>): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", String(filters.q));
  if (Array.isArray(filters.status) && filters.status.length) params.set("status", filters.status.join(","));
  if (Array.isArray(filters.sourcer) && filters.sourcer.length) params.set("sourcer", filters.sourcer.join(","));
  if (Array.isArray(filters.client) && filters.client.length) params.set("client", filters.client.join(","));
  if (filters.jr) params.set("jr", String(filters.jr));
  if (filters.ctcMin != null) params.set("ctcMin", String(filters.ctcMin));
  if (filters.ctcMax != null) params.set("ctcMax", String(filters.ctcMax));
  if (Array.isArray(filters.createdBy) && filters.createdBy.length) params.set("createdBy", filters.createdBy.join(","));
  if (filters.sort && filters.sort !== "updated_at") params.set("sort", String(filters.sort));
  if (filters.asc) params.set("asc", "true");
  return params.toString();
}
