"use client";

import { motion } from "framer-motion";
import { useState, useCallback, useRef, useEffect, Fragment } from "react";
import Link from "next/link";
import {
  useUrlFilters,
  serializeStringArray,
  deserializeStringArray,
  serializeNumberArray,
  deserializeNumberArray,
} from "@/lib/useUrlFilters";
import {
  Search,
  Filter,
  ChevronDown,
  MapPin,
  Plus,
  Download,
  Loader2,
  Sparkles,
  X,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Bookmark,
  Save,
  Trash2,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { createClient } from "@/lib/supabase/client";
import {
  CANDIDATE_COLUMNS,
  PIPELINE_STAGES,
  getStageForStatus,
  getStageName,
} from "@/lib/types";
import type { Candidate, PipelineStage, SavedCandidateList } from "@/lib/types";
import type { ParsedSearch } from "@/lib/search-types";

const supabase = createClient();

interface Sourcer {
  id: string;
  first_name: string | null;
  last_name: string | null;
}

interface ClientLookup {
  id: string;
  name: string;
}

const STAGE_COLORS: Record<PipelineStage, string> = {
  new: "bg-blue-500/15 text-blue-400 border-blue-500/20",
  screening: "bg-amber-500/15 text-amber-400 border-amber-500/20",
  testing: "bg-purple-500/15 text-purple-400 border-purple-500/20",
  interview: "bg-cyan-500/15 text-cyan-400 border-cyan-500/20",
  offer: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  closed: "bg-green-500/15 text-green-300 border-green-500/20",
  rejected: "bg-red-500/15 text-red-400 border-red-500/20",
};

type SortField = "updated_at" | "created_at" | "full_name" | "years_experience" | "current_ctc_lpa" | "expected_ctc_lpa";

const SORT_OPTIONS: { value: SortField; label: string; defaultAsc: boolean }[] = [
  { value: "updated_at", label: "Date Modified", defaultAsc: false },
  { value: "created_at", label: "Date Added", defaultAsc: false },
  { value: "full_name", label: "Name", defaultAsc: true },
  { value: "years_experience", label: "Experience", defaultAsc: false },
  { value: "current_ctc_lpa", label: "Current CTC", defaultAsc: false },
  { value: "expected_ctc_lpa", label: "Expected CTC", defaultAsc: false },
];

function formatTechStack(tech: string | null): string[] {
  if (!tech) return [];
  return tech
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.length < 40)
    .slice(0, 6);
}

// Detects if a query looks like natural language vs simple keywords
const NL_SIGNALS = /(\d+\+|\d+\s*years?|>\s*\d|<\s*\d|\b(?:in|with|from|at|who|and|or|near|under|above|between|looking|find|show|search|good|strong|senior|junior|mid|experienced|developers?|devs?|engineers?|candidates?|people|someone)\b)/i;

function isNaturalLanguage(q: string): boolean {
  const trimmed = q.trim();
  if (trimmed.length < 5) return false;
  const wordCount = trimmed.split(/\s+/).length;
  if (wordCount >= 3) return true;
  return NL_SIGNALS.test(trimmed);
}

export function CandidatesClient({
  initialCandidates,
  totalCount,
  sourcers,
  clients,
  creators,
  initialSavedLists,
}: {
  initialCandidates: Candidate[];
  totalCount: number;
  sourcers: Sourcer[];
  clients: ClientLookup[];
  creators: string[];
  initialSavedLists: SavedCandidateList[];
}) {
  // Read initial filter state from URL params (for back-button / shared links)
  const initParams = typeof window !== "undefined" ? Object.fromEntries(new URLSearchParams(window.location.search)) : {};

  const [candidates, setCandidates] = useState(initialCandidates);
  const [query, setQuery] = useState(initParams.q || "");
  const [loading, setLoading] = useState(false);
  const [statusFilters, setStatusFilters] = useState<string[]>(deserializeStringArray(initParams.status));
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(initialCandidates.length === 100);
  const [parsedSearch, setParsedSearch] = useState<ParsedSearch | null>(null);
  const [nlLoading, setNlLoading] = useState(false);
  const [sortField, setSortField] = useState<SortField>((initParams.sort as SortField) || "updated_at");
  const [sortAsc, setSortAsc] = useState(initParams.asc === "true");

  // Extended filters — initialized from URL params
  const [sourcerFilters, setSourcerFilters] = useState<string[]>(deserializeStringArray(initParams.sourcer));
  const [clientFilters, setClientFilters] = useState<string[]>(deserializeStringArray(initParams.client));
  const [suitableForJrFilter, setSuitableForJrFilter] = useState(initParams.jr || "");
  const [ctcMin, setCtcMin] = useState<number | null>(initParams.ctcMin ? Number(initParams.ctcMin) : null);
  const [ctcMax, setCtcMax] = useState<number | null>(initParams.ctcMax ? Number(initParams.ctcMax) : null);
  const [createdByFilters, setCreatedByFilters] = useState<string[]>(deserializeStringArray(initParams.createdBy));

  // Saved lists
  const [savedLists, setSavedLists] = useState<SavedCandidateList[]>(initialSavedLists);
  const [savePopoverOpen, setSavePopoverOpen] = useState(false);
  const [newListName, setNewListName] = useState("");

  // Build client lookup for display
  const clientMap = new Map(clients.map((c) => [c.id, c.name]));

  const searchTimeout = useRef<NodeJS.Timeout>(null);

  // URL filter sync — write on change, restore on popstate
  const { writeFilters } = useUrlFilters(
    useCallback((params) => {
      const q = params.q || "";
      const statuses = deserializeStringArray(params.status);
      const src = deserializeStringArray(params.sourcer);
      const cl = deserializeStringArray(params.client);
      const jr = params.jr || "";
      const cMin = params.ctcMin ? Number(params.ctcMin) : null;
      const cMax = params.ctcMax ? Number(params.ctcMax) : null;
      const cb = deserializeStringArray(params.createdBy);
      const sf = (params.sort as SortField) || "updated_at";
      const sa = params.asc === "true";
      setQuery(q); setStatusFilters(statuses); setSourcerFilters(src);
      setClientFilters(cl); setSuitableForJrFilter(jr); setCtcMin(cMin); setCtcMax(cMax);
      setCreatedByFilters(cb); setSortField(sf); setSortAsc(sa); setParsedSearch(null); setPage(0);
      fetchCandidates(q, statuses, src, cl, jr, cMin, cMax, cb, 0, sf, sa);
    }, []) // fetchCandidates is stable (empty deps)
  );

  const writeFiltersToUrl = useCallback(
    (q: string, statuses: string[], src: string[], cl: string[], jr: string, cMin: number | null, cMax: number | null, cb: string[], sf: SortField, sa: boolean) => {
      writeFilters({
        ...(q ? { q } : {}),
        ...(statuses.length ? { status: serializeStringArray(statuses) } : {}),
        ...(src.length ? { sourcer: serializeStringArray(src) } : {}),
        ...(cl.length ? { client: serializeStringArray(cl) } : {}),
        ...(jr ? { jr } : {}),
        ...(cMin != null ? { ctcMin: String(cMin) } : {}),
        ...(cMax != null ? { ctcMax: String(cMax) } : {}),
        ...(cb.length ? { createdBy: serializeStringArray(cb) } : {}),
        ...(sf !== "created_at" ? { sort: sf } : {}),
        ...(sa ? { asc: "true" } : {}),
      });
    },
    [writeFilters]
  );

  const loadMoreRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const isLoadingRef = useRef(false); // Guard against multiple simultaneous loads
  const hasMoreRef = useRef(hasMore); // Track hasMore in a ref to avoid observer recreation
  hasMoreRef.current = hasMore;
  const pageRef = useRef(page); // Track page in ref for stable loadMore callback
  pageRef.current = page;

  // Build sourcer lookup for display
  const sourcerName = (s: Sourcer) => [s.first_name, s.last_name].filter(Boolean).join(" ") || "Unknown";
  const sourcerMap = new Map(sourcers.map((s) => [s.id, sourcerName(s)]));

  const fetchWithFilters = useCallback(
    async (
      parsed: ParsedSearch,
      statuses: string[],
      sourcerIds: string[],
      clientNames: string[],
      suitableJr: string,
      ctcMinVal: number | null,
      ctcMaxVal: number | null,
      createdByNames: string[],
      pageNum: number,
      sort: SortField,
      asc: boolean
    ) => {
      setLoading(true);
      let builder = supabase.from("candidates").select(CANDIDATE_COLUMNS);
      const { filters, freetext_terms } = parsed;

      // Apply structured filters
      if (filters.tech_stack?.length) {
        for (const tech of filters.tech_stack) {
          builder = builder.ilike("tech_stack", `%${tech}%`);
        }
      }
      if (filters.city?.length) {
        const cityOr = filters.city
          .map((c) => `city_of_residence.ilike.%${c}%`)
          .join(",");
        builder = builder.or(cityOr);
      }
      if (filters.country?.length) {
        const countryOr = filters.country
          .map((c) => `country_of_residence.ilike.%${c}%`)
          .join(",");
        builder = builder.or(countryOr);
      }
      if (filters.years_experience_gte != null) {
        builder = builder.gte("years_experience", filters.years_experience_gte);
      }
      if (filters.years_experience_lte != null) {
        builder = builder.lte("years_experience", filters.years_experience_lte);
      }
      if (filters.current_ctc_lpa_gte != null) {
        builder = builder.gte("current_ctc_lpa", filters.current_ctc_lpa_gte);
      }
      if (filters.current_ctc_lpa_lte != null) {
        builder = builder.lte("current_ctc_lpa", filters.current_ctc_lpa_lte);
      }
      if (filters.expected_ctc_lpa_lte != null) {
        builder = builder.lte(
          "expected_ctc_lpa",
          filters.expected_ctc_lpa_lte
        );
      }
      if (filters.notice_period_days_lte != null) {
        builder = builder.lte(
          "notice_period_days",
          filters.notice_period_days_lte
        );
      }
      if (filters.source_name?.length) {
        const srcOr = filters.source_name
          .map((s) => `source_name.ilike.%${s}%`)
          .join(",");
        builder = builder.or(srcOr);
      }

      // Freetext terms: only apply when no structured filters exist
      const hasStructuredFilters =
        filters.tech_stack?.length ||
        filters.city?.length ||
        filters.country?.length ||
        filters.years_experience_gte != null ||
        filters.years_experience_lte != null ||
        filters.current_ctc_lpa_gte != null ||
        filters.current_ctc_lpa_lte != null ||
        filters.expected_ctc_lpa_lte != null ||
        filters.notice_period_days_lte != null ||
        filters.source_name?.length;

      if (freetext_terms.length > 0 && !hasStructuredFilters) {
        const termClauses = freetext_terms.flatMap((term) => [
          `full_name.ilike.%${term}%`,
          `tech_stack.ilike.%${term}%`,
          `resume_text.ilike.%${term}%`,
          `about_self.ilike.%${term}%`,
          `previous_work_exp.ilike.%${term}%`,
        ]);
        builder = builder.or(termClauses.join(","));
      }

      // Status filters (from dropdown, independent of NL)
      if (statuses.length > 0) {
        builder = builder.in("general_status", statuses);
      }

      // NL-parsed general_status filter
      if (filters.general_status?.length) {
        builder = builder.in("general_status", filters.general_status);
      }

      // Extended dropdown filters
      if (sourcerIds.length > 0) {
        builder = builder.in("sourcer_id", sourcerIds);
      }
      if (clientNames.length > 0) {
        const clientOr = clientNames.map((n) => `suitable_for_client.ilike.%${n}%`).join(",");
        builder = builder.or(clientOr);
      }
      if (suitableJr.length >= 2) {
        builder = builder.ilike("suitable_for_jr", `%${suitableJr}%`);
      }
      if (ctcMinVal != null) {
        builder = builder.gte("current_ctc_lpa", ctcMinVal);
      }
      if (ctcMaxVal != null) {
        builder = builder.lte("current_ctc_lpa", ctcMaxVal);
      }
      if (createdByNames.length > 0) {
        builder = builder.in("created_by_name", createdByNames);
      }

      const { data } = await builder
        .order(sort, { ascending: asc, nullsFirst: false })
        .range(pageNum * 100, (pageNum + 1) * 100 - 1);

      const results = (data as Candidate[]) || [];
      if (pageNum === 0) {
        setCandidates(results);
      } else {
        setCandidates((prev) => [...prev, ...results]);
      }
      setHasMore(results.length === 100);
      setLoading(false);
      isLoadingRef.current = false;
    },
    []
  );

  const fetchCandidates = useCallback(
    async (
      searchQuery: string,
      statuses: string[],
      sourcerIds: string[],
      clientNames: string[],
      suitableJr: string,
      ctcMinVal: number | null,
      ctcMaxVal: number | null,
      createdByNames: string[],
      pageNum: number,
      sort: SortField,
      asc: boolean
    ) => {
      setLoading(true);
      let builder = supabase.from("candidates").select(CANDIDATE_COLUMNS);

      if (searchQuery.length >= 2) {
        builder = builder.or(
          `full_name.ilike.%${searchQuery}%,email.ilike.%${searchQuery}%,tech_stack.ilike.%${searchQuery}%,city_of_residence.ilike.%${searchQuery}%,resume_text.ilike.%${searchQuery}%`
        );
      }

      if (statuses.length > 0) {
        builder = builder.in("general_status", statuses);
      }

      // Extended dropdown filters
      if (sourcerIds.length > 0) {
        builder = builder.in("sourcer_id", sourcerIds);
      }
      if (clientNames.length > 0) {
        const clientOr = clientNames.map((n) => `suitable_for_client.ilike.%${n}%`).join(",");
        builder = builder.or(clientOr);
      }
      if (suitableJr.length >= 2) {
        builder = builder.ilike("suitable_for_jr", `%${suitableJr}%`);
      }
      if (ctcMinVal != null) {
        builder = builder.gte("current_ctc_lpa", ctcMinVal);
      }
      if (ctcMaxVal != null) {
        builder = builder.lte("current_ctc_lpa", ctcMaxVal);
      }
      if (createdByNames.length > 0) {
        builder = builder.in("created_by_name", createdByNames);
      }

      const { data } = await builder
        .order(sort, { ascending: asc, nullsFirst: false })
        .range(pageNum * 100, (pageNum + 1) * 100 - 1);

      const results = (data as Candidate[]) || [];
      if (pageNum === 0) {
        setCandidates(results);
      } else {
        setCandidates((prev) => [...prev, ...results]);
      }
      setHasMore(results.length === 100);
      setLoading(false);
      isLoadingRef.current = false;
    },
    []
  );

  // On mount (or back-navigation), if URL has filter params, re-fetch with those filters.
  // Next.js router cache may serve stale unfiltered data; this ensures the displayed data
  // matches the URL state.
  useEffect(() => {
    const params = Object.fromEntries(new URLSearchParams(window.location.search));
    const hasFilters = params.q || params.status || params.sourcer || params.client || params.jr || params.ctcMin || params.ctcMax || params.createdBy || (params.sort && params.sort !== "updated_at");
    if (hasFilters) {
      fetchCandidates(
        params.q || "",
        deserializeStringArray(params.status),
        deserializeStringArray(params.sourcer),
        deserializeStringArray(params.client),
        params.jr || "",
        params.ctcMin ? Number(params.ctcMin) : null,
        params.ctcMax ? Number(params.ctcMax) : null,
        deserializeStringArray(params.createdBy),
        0,
        (params.sort as SortField) || "updated_at",
        params.asc === "true"
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run once on mount

  const handleSort = useCallback(
    (field: SortField) => {
      const option = SORT_OPTIONS.find((o) => o.value === field);
      const newAsc = field === sortField ? !sortAsc : (option?.defaultAsc ?? false);
      setSortField(field);
      setSortAsc(newAsc);
      setPage(0);
      if (parsedSearch) {
        fetchWithFilters(parsedSearch, statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, 0, field, newAsc);
      } else {
        fetchCandidates(query, statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, 0, field, newAsc);
      }
      writeFiltersToUrl(query, statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, field, newAsc);
    },
    [sortField, sortAsc, parsedSearch, statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, query, fetchWithFilters, fetchCandidates, writeFiltersToUrl]
  );

  const handleSearch = useCallback(
    (value: string) => {
      setQuery(value);
      setPage(0);
      if (searchTimeout.current) clearTimeout(searchTimeout.current);

      // Clear NL state if query becomes short
      if (value.length < 3) {
        setParsedSearch(null);
        setNlLoading(false);
      }

      searchTimeout.current = setTimeout(async () => {
        if (value.length < 2) {
          setParsedSearch(null);
          fetchCandidates(value, statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, 0, sortField, sortAsc);
          return;
        }

        if (isNaturalLanguage(value)) {
          setNlLoading(true);
          try {
            const res = await fetch("/api/search/parse", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ query: value }),
              signal: AbortSignal.timeout(30000),
            });
            const parsed: ParsedSearch = await res.json();

            if (parsed.filters && parsed.freetext_terms && parsed.explanation) {
              setParsedSearch(parsed);
              setNlLoading(false);
              fetchWithFilters(parsed, statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, 0, sortField, sortAsc);
              writeFiltersToUrl(value, statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, sortField, sortAsc);
              return;
            }
          } catch {
            // Fallback to keyword search
          }
          setNlLoading(false);
        }

        setParsedSearch(null);
        fetchCandidates(value, statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, 0, sortField, sortAsc);
        writeFiltersToUrl(value, statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, sortField, sortAsc);
      }, 500);
    },
    [statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, sortField, sortAsc, fetchCandidates, fetchWithFilters, writeFiltersToUrl]
  );

  const clearNlSearch = useCallback(() => {
    setParsedSearch(null);
    setQuery("");
    setPage(0);
    fetchCandidates("", statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, 0, sortField, sortAsc);
    writeFiltersToUrl("", statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, sortField, sortAsc);
  }, [statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, sortField, sortAsc, fetchCandidates, writeFiltersToUrl]);

  const toggleStatusFilter = useCallback(
    (status: string) => {
      const updated = statusFilters.includes(status)
        ? statusFilters.filter((s) => s !== status)
        : [...statusFilters, status];
      setStatusFilters(updated);
      setPage(0);
      if (parsedSearch) {
        fetchWithFilters(parsedSearch, updated, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, 0, sortField, sortAsc);
      } else {
        fetchCandidates(query, updated, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, 0, sortField, sortAsc);
      }
      writeFiltersToUrl(query, updated, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, sortField, sortAsc);
    },
    [statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, query, parsedSearch, sortField, sortAsc, fetchCandidates, fetchWithFilters, writeFiltersToUrl]
  );

  const loadMore = useCallback(() => {
    if (isLoadingRef.current) return; // Guard against multiple calls
    isLoadingRef.current = true;
    const next = pageRef.current + 1;
    setPage(next);
    pageRef.current = next; // Update ref immediately for subsequent calls
    if (parsedSearch) {
      fetchWithFilters(parsedSearch, statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, next, sortField, sortAsc);
    } else {
      fetchCandidates(query, statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, next, sortField, sortAsc);
    }
  }, [query, statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, parsedSearch, sortField, sortAsc, fetchCandidates, fetchWithFilters]);

  // Extended filter toggles
  const toggleSourcerFilter = useCallback(
    (sourcerId: string) => {
      const updated = sourcerFilters.includes(sourcerId)
        ? sourcerFilters.filter((s) => s !== sourcerId)
        : [...sourcerFilters, sourcerId];
      setSourcerFilters(updated);
      setPage(0);
      if (parsedSearch) {
        fetchWithFilters(parsedSearch, statusFilters, updated, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, 0, sortField, sortAsc);
      } else {
        fetchCandidates(query, statusFilters, updated, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, 0, sortField, sortAsc);
      }
      writeFiltersToUrl(query, statusFilters, updated, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, sortField, sortAsc);
    },
    [sourcerFilters, clientFilters, statusFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, query, parsedSearch, sortField, sortAsc, fetchCandidates, fetchWithFilters, writeFiltersToUrl]
  );

  const toggleClientFilter = useCallback(
    (clientName: string) => {
      const updated = clientFilters.includes(clientName)
        ? clientFilters.filter((c) => c !== clientName)
        : [...clientFilters, clientName];
      setClientFilters(updated);
      setPage(0);
      if (parsedSearch) {
        fetchWithFilters(parsedSearch, statusFilters, sourcerFilters, updated, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, 0, sortField, sortAsc);
      } else {
        fetchCandidates(query, statusFilters, sourcerFilters, updated, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, 0, sortField, sortAsc);
      }
      writeFiltersToUrl(query, statusFilters, sourcerFilters, updated, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, sortField, sortAsc);
    },
    [clientFilters, statusFilters, sourcerFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, query, parsedSearch, sortField, sortAsc, fetchCandidates, fetchWithFilters, writeFiltersToUrl]
  );

  const handleSuitableForJrFilter = useCallback(
    (value: string) => {
      setSuitableForJrFilter(value);
      setPage(0);
      if (searchTimeout.current) clearTimeout(searchTimeout.current);
      searchTimeout.current = setTimeout(() => {
        if (parsedSearch) {
          fetchWithFilters(parsedSearch, statusFilters, sourcerFilters, clientFilters, value, ctcMin, ctcMax, createdByFilters, 0, sortField, sortAsc);
        } else {
          fetchCandidates(query, statusFilters, sourcerFilters, clientFilters, value, ctcMin, ctcMax, createdByFilters, 0, sortField, sortAsc);
        }
        writeFiltersToUrl(query, statusFilters, sourcerFilters, clientFilters, value, ctcMin, ctcMax, createdByFilters, sortField, sortAsc);
      }, 400);
    },
    [statusFilters, sourcerFilters, clientFilters, ctcMin, ctcMax, createdByFilters, query, parsedSearch, sortField, sortAsc, fetchCandidates, fetchWithFilters, writeFiltersToUrl]
  );

  const handleCtcFilter = useCallback(
    (min: number | null, max: number | null) => {
      setCtcMin(min);
      setCtcMax(max);
      setPage(0);
      if (parsedSearch) {
        fetchWithFilters(parsedSearch, statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, min, max, createdByFilters, 0, sortField, sortAsc);
      } else {
        fetchCandidates(query, statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, min, max, createdByFilters, 0, sortField, sortAsc);
      }
      writeFiltersToUrl(query, statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, min, max, createdByFilters, sortField, sortAsc);
    },
    [statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, createdByFilters, query, parsedSearch, sortField, sortAsc, fetchCandidates, fetchWithFilters, writeFiltersToUrl]
  );

  const toggleCreatedByFilter = useCallback(
    (name: string) => {
      const updated = createdByFilters.includes(name)
        ? createdByFilters.filter((n) => n !== name)
        : [...createdByFilters, name];
      setCreatedByFilters(updated);
      setPage(0);
      if (parsedSearch) {
        fetchWithFilters(parsedSearch, statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, updated, 0, sortField, sortAsc);
      } else {
        fetchCandidates(query, statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, updated, 0, sortField, sortAsc);
      }
      writeFiltersToUrl(query, statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, updated, sortField, sortAsc);
    },
    [createdByFilters, statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, query, parsedSearch, sortField, sortAsc, fetchCandidates, fetchWithFilters, writeFiltersToUrl]
  );

  const clearAllFilters = useCallback(() => {
    setStatusFilters([]);
    setSourcerFilters([]);
    setClientFilters([]);
    setSuitableForJrFilter("");
    setCtcMin(null);
    setCtcMax(null);
    setCreatedByFilters([]);
    setPage(0);
    if (parsedSearch) {
      fetchWithFilters(parsedSearch, [], [], [], "", null, null, [], 0, sortField, sortAsc);
    } else {
      fetchCandidates(query, [], [], [], "", null, null, [], 0, sortField, sortAsc);
    }
    writeFiltersToUrl(query, [], [], [], "", null, null, [], sortField, sortAsc);
  }, [query, parsedSearch, sortField, sortAsc, fetchCandidates, fetchWithFilters, writeFiltersToUrl]);

  const loadSavedList = useCallback(
    (list: SavedCandidateList) => {
      const f = list.filters as Record<string, unknown>;
      const q = (f.q as string) || "";
      const statuses = (f.status as string[]) || [];
      const src = (f.sourcer as string[]) || [];
      const cl = (f.client as string[]) || [];
      const jr = (f.jr as string) || "";
      const cMin = (f.ctcMin as number) ?? null;
      const cMax = (f.ctcMax as number) ?? null;
      const cb = (f.createdBy as string[]) || [];
      const sf = ((f.sort as string) || "updated_at") as SortField;
      const sa = (f.asc as boolean) || false;

      setQuery(q); setStatusFilters(statuses); setSourcerFilters(src);
      setClientFilters(cl); setSuitableForJrFilter(jr); setCtcMin(cMin);
      setCtcMax(cMax); setCreatedByFilters(cb); setSortField(sf); setSortAsc(sa);
      setParsedSearch(null); setPage(0);

      fetchCandidates(q, statuses, src, cl, jr, cMin, cMax, cb, 0, sf, sa);
      writeFiltersToUrl(q, statuses, src, cl, jr, cMin, cMax, cb, sf, sa);
    },
    [fetchCandidates, writeFiltersToUrl]
  );

  const saveCurrentFilters = useCallback(
    async (name: string) => {
      const filters = {
        ...(query ? { q: query } : {}),
        ...(statusFilters.length ? { status: statusFilters } : {}),
        ...(sourcerFilters.length ? { sourcer: sourcerFilters } : {}),
        ...(clientFilters.length ? { client: clientFilters } : {}),
        ...(suitableForJrFilter ? { jr: suitableForJrFilter } : {}),
        ...(ctcMin != null ? { ctcMin } : {}),
        ...(ctcMax != null ? { ctcMax } : {}),
        ...(createdByFilters.length ? { createdBy: createdByFilters } : {}),
        ...(sortField !== "updated_at" ? { sort: sortField } : {}),
        ...(sortAsc ? { asc: true } : {}),
      };

      const { data } = await supabase
        .from("saved_candidate_lists")
        .insert({ name, filters })
        .select()
        .single();

      if (data) {
        setSavedLists(prev => [...prev, data as SavedCandidateList].sort((a, b) => a.name.localeCompare(b.name)));
      }
    },
    [query, statusFilters, sourcerFilters, clientFilters, suitableForJrFilter, ctcMin, ctcMax, createdByFilters, sortField, sortAsc]
  );

  const deleteSavedList = useCallback(
    async (id: string) => {
      await supabase.from("saved_candidate_lists").delete().eq("id", id);
      setSavedLists(prev => prev.filter(l => l.id !== id));
    },
    []
  );

  const activeFilterCount =
    statusFilters.length +
    sourcerFilters.length +
    clientFilters.length +
    createdByFilters.length +
    (suitableForJrFilter.length > 0 ? 1 : 0) +
    (ctcMin != null ? 1 : 0) +
    (ctcMax != null ? 1 : 0);

  // Infinite scroll: load more when sentinel comes into view
  // IMPORTANT: We use refs (hasMoreRef, isLoadingRef) inside the callback to avoid
  // recreating the observer when loading/hasMore state changes, which would cause
  // the observer to fire immediately and create an infinite loading loop.
  useEffect(() => {
    const sentinel = loadMoreRef.current;
    const scrollContainer = scrollAreaRef.current?.querySelector('[data-radix-scroll-area-viewport]');
    if (!sentinel || !scrollContainer) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMoreRef.current && !isLoadingRef.current) {
          loadMore();
        }
      },
      {
        root: scrollContainer,
        rootMargin: "200px"
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore]);

  const exportCsv = useCallback(() => {
    const header =
      "Name,Email,Phone,City,Country,Experience,Tech Stack,Status,Source\n";
    const rows = candidates
      .map(
        (c) =>
          `"${c.full_name || ""}","${c.email || ""}","${c.phone || ""}","${c.city_of_residence || ""}","${c.country_of_residence || ""}",${c.years_experience || ""},"${(c.tech_stack || "").replace(/"/g, '""')}","${c.general_status || ""}","${c.source_name || ""}"`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sadhana-candidates-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [candidates]);

  // Build filter badges from parsed search
  const filterBadges: { label: string; key: string }[] = [];
  if (parsedSearch) {
    const f = parsedSearch.filters;
    if (f.tech_stack?.length)
      f.tech_stack.forEach((t) =>
        filterBadges.push({ label: t, key: `tech-${t}` })
      );
    if (f.city?.length)
      f.city.forEach((c) =>
        filterBadges.push({ label: c, key: `city-${c}` })
      );
    if (f.country?.length)
      f.country.forEach((c) =>
        filterBadges.push({ label: c, key: `country-${c}` })
      );
    if (f.years_experience_gte != null)
      filterBadges.push({
        label: `${f.years_experience_gte}+ yrs`,
        key: "exp-gte",
      });
    if (f.years_experience_lte != null)
      filterBadges.push({
        label: `≤${f.years_experience_lte} yrs`,
        key: "exp-lte",
      });
    if (f.current_ctc_lpa_gte != null)
      filterBadges.push({
        label: `CTC ≥${f.current_ctc_lpa_gte}L`,
        key: "ctc-gte",
      });
    if (f.current_ctc_lpa_lte != null)
      filterBadges.push({
        label: `CTC ≤${f.current_ctc_lpa_lte}L`,
        key: "ctc-lte",
      });
    if (f.expected_ctc_lpa_lte != null)
      filterBadges.push({
        label: `Exp CTC ≤${f.expected_ctc_lpa_lte}L`,
        key: "exp-ctc-lte",
      });
    if (f.notice_period_days_lte != null)
      filterBadges.push({
        label: `NP ≤${f.notice_period_days_lte}d`,
        key: "np-lte",
      });
    if (f.source_name?.length)
      f.source_name.forEach((s) =>
        filterBadges.push({ label: `Source: ${s}`, key: `src-${s}` })
      );
  }

  return (
    <motion.div
      className="flex h-full flex-col"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-6 py-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Candidates</h1>
          <p className="text-sm text-muted-foreground">
            {totalCount.toLocaleString()} total &middot; {candidates.length}{" "}
            loaded
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Export
          </Button>
          <Button size="sm" asChild>
            <Link href="/candidates/new">
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Add Candidate
            </Link>
          </Button>
        </div>
      </div>

      {/* Search + Filters */}
      <div className="flex flex-col border-b border-border">
        <div className="flex items-center gap-3 px-6 py-3">
          <div className="relative flex-1 max-w-md">
            {nlLoading ? (
              <Sparkles className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-amber-400 animate-pulse" />
            ) : parsedSearch ? (
              <Sparkles className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-amber-400" />
            ) : (
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            )}
            <Input
              placeholder="Search name, email, skills, or try: &quot;React devs in Bangalore with 5+ years&quot;"
              value={query}
              onChange={(e) => handleSearch(e.target.value)}
              className="h-8 pl-9 text-sm bg-secondary/30"
            />
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8">
                <Filter className="mr-1.5 h-3.5 w-3.5" />
                Status
                {statusFilters.length > 0 && (
                  <Badge
                    variant="secondary"
                    className="ml-1.5 h-4 px-1 text-[10px]"
                  >
                    {statusFilters.length}
                  </Badge>
                )}
                <ChevronDown className="ml-1 h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64 max-h-80 overflow-auto">
              <DropdownMenuLabel>Candidate Status</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {(Object.keys(PIPELINE_STAGES) as PipelineStage[]).map((stage, i) => (
                <Fragment key={stage}>
                  {i > 0 && <DropdownMenuSeparator />}
                  <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground/60 py-1">
                    {getStageName(stage)}
                  </DropdownMenuLabel>
                  {PIPELINE_STAGES[stage].map((status) => (
                    <DropdownMenuCheckboxItem
                      key={status}
                      checked={statusFilters.includes(status)}
                      onCheckedChange={() => toggleStatusFilter(status)}
                    >
                      {status}
                    </DropdownMenuCheckboxItem>
                  ))}
                </Fragment>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Sourcer Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8">
                Sourcer
                {sourcerFilters.length > 0 && (
                  <Badge variant="secondary" className="ml-1.5 h-4 px-1 text-[10px]">
                    {sourcerFilters.length}
                  </Badge>
                )}
                <ChevronDown className="ml-1 h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48 max-h-64 overflow-auto">
              <DropdownMenuLabel>Recruiter</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {sourcers.map((sourcer) => (
                <DropdownMenuCheckboxItem
                  key={sourcer.id}
                  checked={sourcerFilters.includes(sourcer.id)}
                  onCheckedChange={() => toggleSourcerFilter(sourcer.id)}
                >
                  {sourcerName(sourcer)}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Client Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8">
                Client
                {clientFilters.length > 0 && (
                  <Badge variant="secondary" className="ml-1.5 h-4 px-1 text-[10px]">
                    {clientFilters.length}
                  </Badge>
                )}
                <ChevronDown className="ml-1 h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48 max-h-64 overflow-auto">
              <DropdownMenuLabel>Client</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {clients.map((client) => (
                <DropdownMenuCheckboxItem
                  key={client.id}
                  checked={clientFilters.includes(client.name)}
                  onCheckedChange={() => toggleClientFilter(client.name)}
                >
                  {client.name}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Created By Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8">
                Created By
                {createdByFilters.length > 0 && (
                  <Badge variant="secondary" className="ml-1.5 h-4 px-1 text-[10px]">
                    {createdByFilters.length}
                  </Badge>
                )}
                <ChevronDown className="ml-1 h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48 max-h-64 overflow-auto">
              <DropdownMenuLabel>Created By</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {creators.map((name) => (
                <DropdownMenuCheckboxItem
                  key={name}
                  checked={createdByFilters.includes(name)}
                  onCheckedChange={() => toggleCreatedByFilter(name)}
                >
                  {name}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* CTC Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8">
                CTC
                {(ctcMin != null || ctcMax != null) && (
                  <Badge variant="secondary" className="ml-1.5 h-4 px-1 text-[10px]">
                    {ctcMin ?? 0}-{ctcMax ?? "∞"}L
                  </Badge>
                )}
                <ChevronDown className="ml-1 h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48 p-3">
              <DropdownMenuLabel className="px-0 pb-2">CTC Range (LPA)</DropdownMenuLabel>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  placeholder="Min"
                  value={ctcMin ?? ""}
                  onChange={(e) => handleCtcFilter(e.target.value ? Number(e.target.value) : null, ctcMax)}
                  className="h-7 text-xs w-20"
                />
                <span className="text-xs text-muted-foreground">to</span>
                <Input
                  type="number"
                  placeholder="Max"
                  value={ctcMax ?? ""}
                  onChange={(e) => handleCtcFilter(ctcMin, e.target.value ? Number(e.target.value) : null)}
                  className="h-7 text-xs w-20"
                />
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Suitable for JR Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8">
                JR Fit
                {suitableForJrFilter && (
                  <Badge variant="secondary" className="ml-1.5 h-4 px-1 text-[10px]">
                    1
                  </Badge>
                )}
                <ChevronDown className="ml-1 h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48 p-3">
              <DropdownMenuLabel className="px-0 pb-2">Suitable for JR</DropdownMenuLabel>
              <Input
                placeholder="Search JR..."
                value={suitableForJrFilter}
                onChange={(e) => handleSuitableForJrFilter(e.target.value)}
                className="h-7 text-xs"
              />
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Sort Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8">
                {sortAsc ? (
                  <ArrowUp className="mr-1.5 h-3.5 w-3.5" />
                ) : (
                  <ArrowDown className="mr-1.5 h-3.5 w-3.5" />
                )}
                {SORT_OPTIONS.find((o) => o.value === sortField)?.label || "Sort"}
                <ChevronDown className="ml-1 h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-44">
              <DropdownMenuLabel>Sort by</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {SORT_OPTIONS.map((option) => (
                <DropdownMenuCheckboxItem
                  key={option.value}
                  checked={sortField === option.value}
                  onCheckedChange={() => handleSort(option.value)}
                >
                  <span className="flex items-center justify-between w-full">
                    {option.label}
                    {sortField === option.value && (
                      sortAsc ? <ArrowUp className="h-3 w-3 ml-2" /> : <ArrowDown className="h-3 w-3 ml-2" />
                    )}
                  </span>
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {activeFilterCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-xs text-muted-foreground"
              onClick={clearAllFilters}
            >
              <X className="mr-1 h-3 w-3" />
              Clear filters
            </Button>
          )}

          {/* Saved Lists */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8">
                <Bookmark className="mr-1.5 h-3.5 w-3.5" />
                My Lists
                {savedLists.length > 0 && (
                  <Badge variant="secondary" className="ml-1.5 h-4 px-1 text-[10px]">
                    {savedLists.length}
                  </Badge>
                )}
                <ChevronDown className="ml-1 h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Saved Lists</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {savedLists.length === 0 ? (
                <div className="px-2 py-3 text-xs text-muted-foreground text-center">
                  No saved lists yet
                </div>
              ) : (
                savedLists.map((list) => (
                  <DropdownMenuItem
                    key={list.id}
                    className="group flex items-center justify-between cursor-pointer"
                    onSelect={() => loadSavedList(list)}
                  >
                    <span className="truncate text-sm">{list.name}</span>
                    <button
                      type="button"
                      className="opacity-0 group-hover:opacity-100 ml-2 p-0.5 rounded hover:bg-destructive/10 hover:text-destructive transition-opacity"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteSavedList(list.id);
                      }}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </DropdownMenuItem>
                ))
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Save Current Filters */}
          {activeFilterCount > 0 && (
            <Popover open={savePopoverOpen} onOpenChange={setSavePopoverOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="h-8">
                  <Save className="h-3.5 w-3.5" />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-64 p-3">
                <p className="text-sm font-medium mb-2">Save current filters</p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (newListName.trim()) {
                      saveCurrentFilters(newListName.trim());
                      setNewListName("");
                      setSavePopoverOpen(false);
                    }
                  }}
                  className="flex gap-2"
                >
                  <Input
                    placeholder="List name..."
                    value={newListName}
                    onChange={(e) => setNewListName(e.target.value)}
                    className="h-8 text-sm"
                    autoFocus
                  />
                  <Button type="submit" size="sm" className="h-8 shrink-0" disabled={!newListName.trim()}>
                    Save
                  </Button>
                </form>
              </PopoverContent>
            </Popover>
          )}

          {loading && (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          )}
        </div>

        {/* NL explanation bar */}
        {parsedSearch && (
          <div className="flex items-center gap-2 px-6 pb-3 pt-0">
            <Sparkles className="h-3 w-3 shrink-0 text-amber-400" />
            <span className="text-xs text-muted-foreground">
              {parsedSearch.explanation}
            </span>
            <div className="flex flex-wrap gap-1 ml-1">
              {filterBadges.map((b) => (
                <span
                  key={b.key}
                  className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20"
                >
                  {b.label}
                </span>
              ))}
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-5 ml-auto px-1.5 text-xs text-muted-foreground hover:text-foreground"
              onClick={clearNlSearch}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        )}
      </div>

      {/* Table */}
      <ScrollArea className="flex-1 min-h-0" ref={scrollAreaRef}>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[200px] pl-6">Name</TableHead>
              <TableHead className="w-[110px]">Phone</TableHead>
              <TableHead className="w-[130px]">Tagged JR</TableHead>
              <TableHead className="w-[110px]">Location</TableHead>
              <TableHead className="w-[60px] text-right">Exp</TableHead>
              <TableHead className="w-[80px] text-right">CTC</TableHead>
              <TableHead className="w-[70px] text-right">Notice</TableHead>
              <TableHead className="w-[90px]">Status</TableHead>
              <TableHead className="w-[100px]">Source</TableHead>
              <TableHead className="w-[160px]">Skills</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {candidates.map((c) => {
              const stage = getStageForStatus(c.general_status);
              const skills = formatTechStack(c.tech_stack);
              const name =
                c.full_name || c.first_name || c.email || "Unknown";

              return (
                <TableRow
                  key={c.id}
                  data-row
                  className="group cursor-pointer border-b border-border/50 transition-colors hover:bg-muted/50"
                >
                  <TableCell className="pl-6">
                    <Link
                      href={`/candidates/${c.id}`}
                      className="flex flex-col"
                    >
                      <span className="font-medium text-foreground group-hover:text-primary transition-colors truncate max-w-[180px]">
                        {name}
                      </span>
                      <span className="text-xs text-muted-foreground truncate max-w-[180px]">
                        {c.email || "No email"}
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-muted-foreground truncate block max-w-[100px]">
                      {c.phone || "\u2014"}
                    </span>
                  </TableCell>
                  <TableCell>
                    {c.suitable_for_jr ? (
                      <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium bg-secondary text-secondary-foreground truncate max-w-[120px]">
                        {c.suitable_for_jr}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground/50">&mdash;</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {c.city_of_residence ? (
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate max-w-[80px]">
                          {c.city_of_residence}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground/50">&mdash;</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {c.years_experience != null && c.years_experience > 0 ? (
                      <span className="text-sm text-muted-foreground">
                        {c.years_experience}y
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground/50">
                        &mdash;
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {c.current_ctc_lpa != null && c.current_ctc_lpa > 0 ? (
                      <span className="text-sm text-muted-foreground">
                        {c.current_ctc_lpa}L
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground/50">&mdash;</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {c.notice_period_days != null && c.notice_period_days > 0 ? (
                      <span className="text-sm text-muted-foreground">
                        {c.notice_period_days}d
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground/50">&mdash;</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={`text-[10px] font-medium ${STAGE_COLORS[stage]}`}
                    >
                      {c.general_status || "New"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-muted-foreground truncate block max-w-[90px]">
                      {c.source_name || "\u2014"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {skills.slice(0, 3).map((s) => (
                        <span
                          key={s}
                          className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium bg-secondary text-secondary-foreground"
                        >
                          {s}
                        </span>
                      ))}
                      {skills.length > 3 && (
                        <span className="text-[10px] text-muted-foreground">
                          +{skills.length - 3}
                        </span>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        {/* Infinite scroll sentinel */}
        <div ref={loadMoreRef} className="h-1" />
        {hasMore && loading && (
          <div className="flex justify-center py-4">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        )}

        {candidates.length === 0 && !loading && (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Search className="mb-3 h-8 w-8" />
            <p className="text-sm">No candidates found</p>
            <p className="text-xs mt-1">
              Try adjusting your search or filters
            </p>
          </div>
        )}
      </ScrollArea>
    </motion.div>
  );
}
