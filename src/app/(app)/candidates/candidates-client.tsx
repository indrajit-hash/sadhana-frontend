"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Search,
  Filter,
  ChevronDown,
  MapPin,
  Clock,
  ExternalLink,
  Plus,
  Download,
  Loader2,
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
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/lib/supabase";
import {
  CANDIDATE_COLUMNS,
  getStageForStatus,
  getStageName,
} from "@/lib/types";
import type { Candidate, PipelineStage } from "@/lib/types";

const STAGE_COLORS: Record<PipelineStage, string> = {
  new: "bg-blue-500/15 text-blue-400 border-blue-500/20",
  screening: "bg-amber-500/15 text-amber-400 border-amber-500/20",
  testing: "bg-purple-500/15 text-purple-400 border-purple-500/20",
  interview: "bg-cyan-500/15 text-cyan-400 border-cyan-500/20",
  offer: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  closed: "bg-green-500/15 text-green-300 border-green-500/20",
  rejected: "bg-red-500/15 text-red-400 border-red-500/20",
};

function formatTechStack(tech: string | null): string[] {
  if (!tech) return [];
  return tech
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.length < 40)
    .slice(0, 6);
}

export function CandidatesClient({
  initialCandidates,
  totalCount,
}: {
  initialCandidates: Candidate[];
  totalCount: number;
}) {
  const [candidates, setCandidates] = useState(initialCandidates);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [stageFilters, setStageFilters] = useState<PipelineStage[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(initialCandidates.length === 100);
  const searchTimeout = useRef<NodeJS.Timeout>(null);

  const fetchCandidates = useCallback(
    async (searchQuery: string, stages: PipelineStage[], pageNum: number) => {
      setLoading(true);
      let builder = supabase
        .from("candidates")
        .select(CANDIDATE_COLUMNS);

      if (searchQuery.length >= 2) {
        builder = builder.or(
          `full_name.ilike.%${searchQuery}%,email.ilike.%${searchQuery}%,tech_stack.ilike.%${searchQuery}%,city_of_residence.ilike.%${searchQuery}%`
        );
      }

      if (stages.length > 0) {
        const { PIPELINE_STAGES } = await import("@/lib/types");
        const allStatuses = stages.flatMap(
          (s) => PIPELINE_STAGES[s] as unknown as string[]
        );
        builder = builder.in("general_status", allStatuses);
      }

      const { data } = await builder
        .order("created_at", { ascending: false })
        .range(pageNum * 100, (pageNum + 1) * 100 - 1);

      const results = (data as Candidate[]) || [];
      if (pageNum === 0) {
        setCandidates(results);
      } else {
        setCandidates((prev) => [...prev, ...results]);
      }
      setHasMore(results.length === 100);
      setLoading(false);
    },
    []
  );

  const handleSearch = useCallback(
    (value: string) => {
      setQuery(value);
      setPage(0);
      if (searchTimeout.current) clearTimeout(searchTimeout.current);
      searchTimeout.current = setTimeout(() => {
        fetchCandidates(value, stageFilters, 0);
      }, 300);
    },
    [stageFilters, fetchCandidates]
  );

  const toggleStageFilter = useCallback(
    (stage: PipelineStage) => {
      const updated = stageFilters.includes(stage)
        ? stageFilters.filter((s) => s !== stage)
        : [...stageFilters, stage];
      setStageFilters(updated);
      setPage(0);
      fetchCandidates(query, updated, 0);
    },
    [stageFilters, query, fetchCandidates]
  );

  const loadMore = useCallback(() => {
    const next = page + 1;
    setPage(next);
    fetchCandidates(query, stageFilters, next);
  }, [page, query, stageFilters, fetchCandidates]);

  const exportCsv = useCallback(() => {
    const header = "Name,Email,Phone,City,Country,Experience,Tech Stack,Status,Source\n";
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

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-6 py-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Candidates</h1>
          <p className="text-sm text-muted-foreground">
            {totalCount.toLocaleString()} total &middot; {candidates.length} loaded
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
      <div className="flex items-center gap-3 border-b border-border px-6 py-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search name, email, skills, city..."
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            className="h-8 pl-9 text-sm bg-secondary/30"
          />
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-8">
              <Filter className="mr-1.5 h-3.5 w-3.5" />
              Stage
              {stageFilters.length > 0 && (
                <Badge variant="secondary" className="ml-1.5 h-4 px-1 text-[10px]">
                  {stageFilters.length}
                </Badge>
              )}
              <ChevronDown className="ml-1 h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-48">
            <DropdownMenuLabel>Pipeline Stage</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {(
              ["new", "screening", "testing", "interview", "offer", "closed", "rejected"] as PipelineStage[]
            ).map((stage) => (
              <DropdownMenuCheckboxItem
                key={stage}
                checked={stageFilters.includes(stage)}
                onCheckedChange={() => toggleStageFilter(stage)}
              >
                {getStageName(stage)}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {stageFilters.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-xs text-muted-foreground"
            onClick={() => {
              setStageFilters([]);
              setPage(0);
              fetchCandidates(query, [], 0);
            }}
          >
            Clear filters
          </Button>
        )}

        {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
      </div>

      {/* Table */}
      <ScrollArea className="flex-1">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[240px] pl-6">Name</TableHead>
              <TableHead className="w-[180px]">Skills</TableHead>
              <TableHead className="w-[130px]">Location</TableHead>
              <TableHead className="w-[80px] text-right">Exp</TableHead>
              <TableHead className="w-[100px]">Stage</TableHead>
              <TableHead className="w-[120px]">Source</TableHead>
              <TableHead className="w-[60px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {candidates.map((c) => {
              const stage = getStageForStatus(c.general_status);
              const skills = formatTechStack(c.tech_stack);
              const name = c.full_name || c.first_name || c.email || "Unknown";

              return (
                <TableRow
                  key={c.id}
                  data-row
                  className="group cursor-pointer border-b border-border/50"
                >
                  <TableCell className="pl-6">
                    <Link
                      href={`/candidates/${c.id}`}
                      className="flex flex-col"
                    >
                      <span className="font-medium text-foreground group-hover:text-primary transition-colors truncate max-w-[220px]">
                        {name}
                      </span>
                      <span className="text-xs text-muted-foreground truncate max-w-[220px]">
                        {c.email || "No email"}
                      </span>
                    </Link>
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
                  <TableCell>
                    {c.city_of_residence && (
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate max-w-[100px]">
                          {c.city_of_residence}
                        </span>
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {c.years_experience != null && c.years_experience > 0 ? (
                      <div className="flex items-center justify-end gap-1 text-sm text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {c.years_experience}y
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground/50">&mdash;</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={`text-[10px] font-medium ${STAGE_COLORS[stage]}`}
                    >
                      {getStageName(stage)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-muted-foreground truncate block max-w-[100px]">
                      {c.source_name || "\u2014"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {c.linkedin_url && (
                        <a
                          href={c.linkedin_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="p-1 rounded hover:bg-accent"
                        >
                          <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                        </a>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        {/* Load more */}
        {hasMore && (
          <div className="flex justify-center py-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={loadMore}
              disabled={loading}
            >
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Load more
            </Button>
          </div>
        )}

        {candidates.length === 0 && !loading && (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Search className="mb-3 h-8 w-8" />
            <p className="text-sm">No candidates found</p>
            <p className="text-xs mt-1">Try adjusting your search or filters</p>
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
