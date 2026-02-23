"use client";

import { motion } from "framer-motion";
import { useState, useCallback, useRef, useEffect } from "react";
import Link from "next/link";
import {
  useUrlFilters,
  serializeStringArray,
  deserializeStringArray,
  serializeNumberArray,
  deserializeNumberArray,
  serializeBooleanOrNull,
  deserializeBooleanOrNull,
} from "@/lib/useUrlFilters";
import {
  Search,
  Plus,
  MapPin,
  Clock,
  Users,
  Target,
  Loader2,
  ChevronRight,
  ChevronDown,
  Filter,
  ArrowUp,
  ArrowDown,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { createClient } from "@/lib/supabase/client";

const supabase = createClient();

type SortField = "updated_at" | "created_at" | "priority" | "target_closure_date";

const SORT_OPTIONS: { value: SortField; label: string; defaultAsc: boolean }[] = [
  { value: "updated_at", label: "Date Modified", defaultAsc: false },
  { value: "created_at", label: "Date Created", defaultAsc: false },
  { value: "priority", label: "Priority", defaultAsc: true },
  { value: "target_closure_date", label: "Target Closure", defaultAsc: true },
];

const NAUKRI_STATUS_OPTIONS = [
  { value: "true", label: "Posted" },
  { value: "false", label: "Not Posted" },
  { value: "NA", label: "N/A" },
];

interface StatusDef {
  id: string;
  status_name: string;
  sort_order: number;
}

interface Client {
  id: string;
  name: string;
}

const JR_COLUMNS = "id, jr_number, position_name_text, min_years_exp, comp_range, num_open_positions, preferred_cities, mandatory_technologies, optional_technologies, engagement_type, priority, hiring_industry_type, target_closure_date, naukri_post_status, linkedin_post_status, share_with_partners, published_on_website, status_id, client_id, created_by_name, created_at";

function formatTechs(tech: string | null): string[] {
  if (!tech) return [];
  return tech
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.length < 40)
    .slice(0, 5);
}

export function JRsClient({
  initialJRs,
  totalCount,
  statuses,
  clients,
  creators,
}: {
  initialJRs: any[];
  totalCount: number;
  statuses: StatusDef[];
  clients: Client[];
  creators: string[];
}) {
  // Read initial filter state from URL params (for back-button / shared links)
  const initParams = typeof window !== "undefined" ? Object.fromEntries(new URLSearchParams(window.location.search)) : {};

  const [jrs, setJrs] = useState(initialJRs);
  const [query, setQuery] = useState(initParams.q || "");
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(initialJRs.length === 100);

  // Filters — initialized from URL params
  const [statusFilters, setStatusFilters] = useState<string[]>(deserializeStringArray(initParams.status));
  const [priorityFilters, setPriorityFilters] = useState<number[]>(deserializeNumberArray(initParams.priority));
  const [clientFilters, setClientFilters] = useState<string[]>(deserializeStringArray(initParams.client));
  const [publishedFilter, setPublishedFilter] = useState<boolean | null>(deserializeBooleanOrNull(initParams.published));
  const [naukriFilters, setNaukriFilters] = useState<string[]>(deserializeStringArray(initParams.naukri));
  const [createdByFilters, setCreatedByFilters] = useState<string[]>(deserializeStringArray(initParams.createdBy));

  // Sorting — initialized from URL params
  const [sortField, setSortField] = useState<SortField>((initParams.sort as SortField) || "updated_at");
  const [sortAsc, setSortAsc] = useState(initParams.asc === "true");

  const searchTimeout = useRef<NodeJS.Timeout>(null);

  // URL filter sync — write on change, restore on popstate
  const { writeFilters } = useUrlFilters(
    useCallback((params) => {
      // Restore state from URL on back/forward
      const q = params.q || "";
      const s = deserializeStringArray(params.status);
      const p = deserializeNumberArray(params.priority);
      const c = deserializeStringArray(params.client);
      const pub = deserializeBooleanOrNull(params.published);
      const n = deserializeStringArray(params.naukri);
      const cb = deserializeStringArray(params.createdBy);
      const sf = (params.sort as SortField) || "updated_at";
      const sa = params.asc === "true";
      setQuery(q); setStatusFilters(s); setPriorityFilters(p);
      setClientFilters(c); setPublishedFilter(pub); setNaukriFilters(n);
      setCreatedByFilters(cb); setSortField(sf); setSortAsc(sa); setPage(0);
      fetchJRs(q, s, p, c, pub, n, cb, 0, sf, sa);
    }, []) // fetchJRs is stable (empty deps)
  );

  // Sync filters to URL whenever they change
  const writeFiltersToUrl = useCallback(
    (q: string, s: string[], p: number[], c: string[], pub: boolean | null, n: string[], cb: string[], sf: SortField, sa: boolean) => {
      writeFilters({
        ...(q ? { q } : {}),
        ...(s.length ? { status: serializeStringArray(s) } : {}),
        ...(p.length ? { priority: serializeNumberArray(p) } : {}),
        ...(c.length ? { client: serializeStringArray(c) } : {}),
        ...(pub !== null ? { published: serializeBooleanOrNull(pub) } : {}),
        ...(n.length ? { naukri: serializeStringArray(n) } : {}),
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

  // Build status lookup for display
  const statusMap = new Map(statuses.map((s) => [s.id, s.status_name]));
  const clientMap = new Map(clients.map((c) => [c.id, c.name]));

  const fetchJRs = useCallback(
    async (
      searchQuery: string,
      statusIds: string[],
      priorities: number[],
      clientIds: string[],
      published: boolean | null,
      naukri: string[],
      createdByNames: string[],
      pageNum: number,
      sort: SortField,
      asc: boolean
    ) => {
      setLoading(true);
      let builder = supabase.from("job_requisitions").select(JR_COLUMNS);

      // Text search
      if (searchQuery.length >= 2) {
        builder = builder.or(
          `jr_number.ilike.%${searchQuery}%,position_name_text.ilike.%${searchQuery}%,mandatory_technologies.ilike.%${searchQuery}%,preferred_cities.ilike.%${searchQuery}%`
        );
      }

      // Status filter
      if (statusIds.length > 0) {
        builder = builder.in("status_id", statusIds);
      }

      // Priority filter
      if (priorities.length > 0) {
        builder = builder.in("priority", priorities);
      }

      // Client filter
      if (clientIds.length > 0) {
        builder = builder.in("client_id", clientIds);
      }

      // Published filter
      if (published !== null) {
        builder = builder.eq("published_on_website", published);
      }

      // Naukri status filter
      if (naukri.length > 0) {
        builder = builder.in("naukri_post_status", naukri);
      }

      // Created By filter
      if (createdByNames.length > 0) {
        builder = builder.in("created_by_name", createdByNames);
      }

      const { data } = await builder
        .order(sort, { ascending: asc, nullsFirst: false })
        .range(pageNum * 100, (pageNum + 1) * 100 - 1);

      const results = data || [];
      if (pageNum === 0) {
        setJrs(results);
      } else {
        setJrs((prev) => [...prev, ...results]);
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
    const hasFilters = params.q || params.status || params.priority || params.client || params.published || params.naukri || params.createdBy || (params.sort && params.sort !== "updated_at");
    if (hasFilters) {
      fetchJRs(
        params.q || "",
        deserializeStringArray(params.status),
        deserializeNumberArray(params.priority),
        deserializeStringArray(params.client),
        deserializeBooleanOrNull(params.published),
        deserializeStringArray(params.naukri),
        deserializeStringArray(params.createdBy),
        0,
        (params.sort as SortField) || "updated_at",
        params.asc === "true"
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run once on mount

  const handleSearch = useCallback(
    (value: string) => {
      setQuery(value);
      setPage(0);
      if (searchTimeout.current) clearTimeout(searchTimeout.current);

      searchTimeout.current = setTimeout(() => {
        fetchJRs(
          value,
          statusFilters,
          priorityFilters,
          clientFilters,
          publishedFilter,
          naukriFilters,
          createdByFilters,
          0,
          sortField,
          sortAsc
        );
        writeFiltersToUrl(value, statusFilters, priorityFilters, clientFilters, publishedFilter, naukriFilters, createdByFilters, sortField, sortAsc);
      }, 300);
    },
    [statusFilters, priorityFilters, clientFilters, publishedFilter, naukriFilters, createdByFilters, sortField, sortAsc, fetchJRs, writeFiltersToUrl]
  );

  const handleSort = useCallback(
    (field: SortField) => {
      const option = SORT_OPTIONS.find((o) => o.value === field);
      const newAsc = field === sortField ? !sortAsc : (option?.defaultAsc ?? false);
      setSortField(field);
      setSortAsc(newAsc);
      setPage(0);
      fetchJRs(query, statusFilters, priorityFilters, clientFilters, publishedFilter, naukriFilters, createdByFilters, 0, field, newAsc);
      writeFiltersToUrl(query, statusFilters, priorityFilters, clientFilters, publishedFilter, naukriFilters, createdByFilters, field, newAsc);
    },
    [query, statusFilters, priorityFilters, clientFilters, publishedFilter, naukriFilters, createdByFilters, sortField, sortAsc, fetchJRs, writeFiltersToUrl]
  );

  const toggleStatusFilter = useCallback(
    (statusId: string) => {
      const updated = statusFilters.includes(statusId)
        ? statusFilters.filter((s) => s !== statusId)
        : [...statusFilters, statusId];
      setStatusFilters(updated);
      setPage(0);
      fetchJRs(query, updated, priorityFilters, clientFilters, publishedFilter, naukriFilters, createdByFilters, 0, sortField, sortAsc);
      writeFiltersToUrl(query, updated, priorityFilters, clientFilters, publishedFilter, naukriFilters, createdByFilters, sortField, sortAsc);
    },
    [query, statusFilters, priorityFilters, clientFilters, publishedFilter, naukriFilters, createdByFilters, sortField, sortAsc, fetchJRs, writeFiltersToUrl]
  );

  const togglePriorityFilter = useCallback(
    (priority: number) => {
      const updated = priorityFilters.includes(priority)
        ? priorityFilters.filter((p) => p !== priority)
        : [...priorityFilters, priority];
      setPriorityFilters(updated);
      setPage(0);
      fetchJRs(query, statusFilters, updated, clientFilters, publishedFilter, naukriFilters, createdByFilters, 0, sortField, sortAsc);
      writeFiltersToUrl(query, statusFilters, updated, clientFilters, publishedFilter, naukriFilters, createdByFilters, sortField, sortAsc);
    },
    [query, statusFilters, priorityFilters, clientFilters, publishedFilter, naukriFilters, createdByFilters, sortField, sortAsc, fetchJRs, writeFiltersToUrl]
  );

  const toggleClientFilter = useCallback(
    (clientId: string) => {
      const updated = clientFilters.includes(clientId)
        ? clientFilters.filter((c) => c !== clientId)
        : [...clientFilters, clientId];
      setClientFilters(updated);
      setPage(0);
      fetchJRs(query, statusFilters, priorityFilters, updated, publishedFilter, naukriFilters, createdByFilters, 0, sortField, sortAsc);
      writeFiltersToUrl(query, statusFilters, priorityFilters, updated, publishedFilter, naukriFilters, createdByFilters, sortField, sortAsc);
    },
    [query, statusFilters, priorityFilters, clientFilters, publishedFilter, naukriFilters, createdByFilters, sortField, sortAsc, fetchJRs, writeFiltersToUrl]
  );

  const togglePublishedFilter = useCallback(
    (value: boolean | null) => {
      setPublishedFilter(value);
      setPage(0);
      fetchJRs(query, statusFilters, priorityFilters, clientFilters, value, naukriFilters, createdByFilters, 0, sortField, sortAsc);
      writeFiltersToUrl(query, statusFilters, priorityFilters, clientFilters, value, naukriFilters, createdByFilters, sortField, sortAsc);
    },
    [query, statusFilters, priorityFilters, clientFilters, naukriFilters, createdByFilters, sortField, sortAsc, fetchJRs, writeFiltersToUrl]
  );

  const toggleNaukriFilter = useCallback(
    (status: string) => {
      const updated = naukriFilters.includes(status)
        ? naukriFilters.filter((s) => s !== status)
        : [...naukriFilters, status];
      setNaukriFilters(updated);
      setPage(0);
      fetchJRs(query, statusFilters, priorityFilters, clientFilters, publishedFilter, updated, createdByFilters, 0, sortField, sortAsc);
      writeFiltersToUrl(query, statusFilters, priorityFilters, clientFilters, publishedFilter, updated, createdByFilters, sortField, sortAsc);
    },
    [query, statusFilters, priorityFilters, clientFilters, publishedFilter, naukriFilters, createdByFilters, sortField, sortAsc, fetchJRs, writeFiltersToUrl]
  );

  const clearFilters = useCallback(() => {
    setStatusFilters([]);
    setPriorityFilters([]);
    setClientFilters([]);
    setPublishedFilter(null);
    setNaukriFilters([]);
    setCreatedByFilters([]);
    setPage(0);
    fetchJRs(query, [], [], [], null, [], [], 0, sortField, sortAsc);
    writeFiltersToUrl(query, [], [], [], null, [], [], sortField, sortAsc);
  }, [query, sortField, sortAsc, fetchJRs, writeFiltersToUrl]);

  const loadMore = useCallback(() => {
    if (isLoadingRef.current) return; // Guard against multiple calls
    isLoadingRef.current = true;
    const next = pageRef.current + 1;
    setPage(next);
    pageRef.current = next; // Update ref immediately for subsequent calls
    fetchJRs(
      query,
      statusFilters,
      priorityFilters,
      clientFilters,
      publishedFilter,
      naukriFilters,
      createdByFilters,
      next,
      sortField,
      sortAsc
    );
  }, [query, statusFilters, priorityFilters, clientFilters, publishedFilter, naukriFilters, createdByFilters, sortField, sortAsc, fetchJRs]);

  // Infinite scroll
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
        rootMargin: "200px",
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore]);

  const toggleCreatedByFilter = useCallback(
    (name: string) => {
      const updated = createdByFilters.includes(name)
        ? createdByFilters.filter((n) => n !== name)
        : [...createdByFilters, name];
      setCreatedByFilters(updated);
      setPage(0);
      fetchJRs(query, statusFilters, priorityFilters, clientFilters, publishedFilter, naukriFilters, updated, 0, sortField, sortAsc);
      writeFiltersToUrl(query, statusFilters, priorityFilters, clientFilters, publishedFilter, naukriFilters, updated, sortField, sortAsc);
    },
    [query, statusFilters, priorityFilters, clientFilters, publishedFilter, naukriFilters, createdByFilters, sortField, sortAsc, fetchJRs, writeFiltersToUrl]
  );

  const activeFilterCount =
    statusFilters.length +
    priorityFilters.length +
    clientFilters.length +
    (publishedFilter !== null ? 1 : 0) +
    naukriFilters.length +
    createdByFilters.length;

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
          <h1 className="text-lg font-semibold tracking-tight">
            Job Requisitions
          </h1>
          <p className="text-sm text-muted-foreground">
            {totalCount} total &middot; {jrs.length} loaded
          </p>
        </div>
        <Button size="sm" asChild>
          <Link href="/jrs/new">
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            New JR
          </Link>
        </Button>
      </div>

      {/* Search + Filters */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-6 py-3">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search JR number, position, skills, city..."
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            className="h-8 pl-9 text-sm bg-secondary/30"
          />
        </div>

        {/* Status Filter */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-8">
              <Filter className="mr-1.5 h-3.5 w-3.5" />
              Status
              {statusFilters.length > 0 && (
                <Badge variant="secondary" className="ml-1.5 h-4 px-1 text-[10px]">
                  {statusFilters.length}
                </Badge>
              )}
              <ChevronDown className="ml-1 h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56 max-h-64 overflow-auto">
            <DropdownMenuLabel>JR Status</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {statuses.map((status) => (
              <DropdownMenuCheckboxItem
                key={status.id}
                checked={statusFilters.includes(status.id)}
                onCheckedChange={() => toggleStatusFilter(status.id)}
              >
                {status.status_name}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Priority Filter */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-8">
              <Target className="mr-1.5 h-3.5 w-3.5" />
              Priority
              {priorityFilters.length > 0 && (
                <Badge variant="secondary" className="ml-1.5 h-4 px-1 text-[10px]">
                  {priorityFilters.length}
                </Badge>
              )}
              <ChevronDown className="ml-1 h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-36">
            <DropdownMenuLabel>Priority Level</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {[1, 2, 3, 4, 5].map((p) => (
              <DropdownMenuCheckboxItem
                key={p}
                checked={priorityFilters.includes(p)}
                onCheckedChange={() => togglePriorityFilter(p)}
              >
                P{p} {p <= 2 ? "(High)" : p >= 4 ? "(Low)" : ""}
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
          <DropdownMenuContent align="start" className="w-56 max-h-64 overflow-auto">
            <DropdownMenuLabel>Client</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {clients.map((client) => (
              <DropdownMenuCheckboxItem
                key={client.id}
                checked={clientFilters.includes(client.id)}
                onCheckedChange={() => toggleClientFilter(client.id)}
              >
                {client.name}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Published Filter */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-8">
              Published
              {publishedFilter !== null && (
                <Badge variant="secondary" className="ml-1.5 h-4 px-1 text-[10px]">
                  1
                </Badge>
              )}
              <ChevronDown className="ml-1 h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-36">
            <DropdownMenuLabel>On Website</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem
              checked={publishedFilter === null}
              onCheckedChange={() => togglePublishedFilter(null)}
            >
              All
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={publishedFilter === true}
              onCheckedChange={() => togglePublishedFilter(true)}
            >
              Published
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={publishedFilter === false}
              onCheckedChange={() => togglePublishedFilter(false)}
            >
              Not Published
            </DropdownMenuCheckboxItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Naukri Filter */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-8">
              Naukri
              {naukriFilters.length > 0 && (
                <Badge variant="secondary" className="ml-1.5 h-4 px-1 text-[10px]">
                  {naukriFilters.length}
                </Badge>
              )}
              <ChevronDown className="ml-1 h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-36">
            <DropdownMenuLabel>Naukri Status</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {NAUKRI_STATUS_OPTIONS.map((opt) => (
              <DropdownMenuCheckboxItem
                key={opt.value}
                checked={naukriFilters.includes(opt.value)}
                onCheckedChange={() => toggleNaukriFilter(opt.value)}
              >
                {opt.label}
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
                  {sortField === option.value &&
                    (sortAsc ? <ArrowUp className="h-3 w-3 ml-2" /> : <ArrowDown className="h-3 w-3 ml-2" />)}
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
            onClick={clearFilters}
          >
            <X className="mr-1 h-3 w-3" />
            Clear filters
          </Button>
        )}

        {loading && (
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>

      {/* JR List */}
      <ScrollArea className="flex-1 min-h-0" ref={scrollAreaRef}>
        <div className="divide-y divide-border/50">
          {jrs.map((jr) => {
            const techs = formatTechs(jr.mandatory_technologies);
            const statusName = statusMap.get(jr.status_id) || "";
            const clientName = clientMap.get(jr.client_id) || "";

            return (
              <Link
                key={jr.id}
                href={`/jrs/${jr.id}`}
                className="group flex items-start gap-4 px-6 py-4 hover:bg-accent/30 transition-all duration-200"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs text-primary font-medium">
                      {jr.jr_number || "No JR#"}
                    </span>
                    {jr.priority && jr.priority <= 2 && (
                      <Badge
                        variant="outline"
                        className="bg-red-500/10 text-red-400 border-red-500/20 text-[10px]"
                      >
                        <Target className="mr-0.5 h-2.5 w-2.5" />
                        P{jr.priority}
                      </Badge>
                    )}
                    {statusName && (
                      <Badge variant="outline" className="text-[10px]">
                        {statusName}
                      </Badge>
                    )}
                    {jr.engagement_type && (
                      <span className="text-[10px] text-muted-foreground">
                        {jr.engagement_type}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-medium text-foreground truncate">
                    {jr.position_name_text || "Open Position"}
                  </p>
                  {clientName && (
                    <p className="text-xs text-muted-foreground truncate">
                      {clientName}
                    </p>
                  )}

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    {jr.preferred_cities && (
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {jr.preferred_cities.split(",").slice(0, 2).join(", ")}
                      </span>
                    )}
                    {jr.min_years_exp && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {jr.min_years_exp}+ years
                      </span>
                    )}
                    {jr.num_open_positions && (
                      <span className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {jr.num_open_positions} positions
                      </span>
                    )}
                    {jr.comp_range && (
                      <span>{jr.comp_range}</span>
                    )}
                  </div>

                  {techs.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {techs.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium bg-secondary text-secondary-foreground"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <ChevronRight className="mt-2 h-4 w-4 text-muted-foreground/50 group-hover:text-muted-foreground transition-colors" />
              </Link>
            );
          })}
        </div>

        {/* Infinite scroll sentinel */}
        <div ref={loadMoreRef} className="h-1" />
        {hasMore && loading && (
          <div className="flex justify-center py-4">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        )}

        {jrs.length === 0 && !loading && (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Search className="mb-3 h-8 w-8" />
            <p className="text-sm">No requisitions found</p>
          </div>
        )}
      </ScrollArea>
    </motion.div>
  );
}
