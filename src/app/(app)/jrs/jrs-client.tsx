"use client";

import { useState, useCallback, useRef } from "react";
import Link from "next/link";
import {
  Search,
  Plus,
  MapPin,
  Clock,
  Users,
  Target,
  Loader2,
  ChevronRight,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { createClient } from "@/lib/supabase/client";

const supabase = createClient();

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
}: {
  initialJRs: any[];
  totalCount: number;
}) {
  const [jrs, setJrs] = useState(initialJRs);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const searchTimeout = useRef<NodeJS.Timeout>(null);

  const handleSearch = useCallback((value: string) => {
    setQuery(value);
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(async () => {
      if (value.length < 2) {
        // Reset to initial
        const { data } = await supabase
          .from("job_requisitions")
          .select(
            "id, jr_number, position_name_text, min_years_exp, comp_range, num_open_positions, preferred_cities, mandatory_technologies, optional_technologies, engagement_type, priority, hiring_industry_type, target_closure_date, naukri_post_status, linkedin_post_status, share_with_partners, created_at"
          )
          .order("created_at", { ascending: false })
          .limit(100);
        setJrs(data || []);
        return;
      }
      setLoading(true);
      const { data } = await supabase
        .from("job_requisitions")
        .select(
          "id, jr_number, position_name_text, min_years_exp, comp_range, num_open_positions, preferred_cities, mandatory_technologies, optional_technologies, engagement_type, priority, hiring_industry_type, target_closure_date, naukri_post_status, linkedin_post_status, share_with_partners, created_at"
        )
        .or(
          `jr_number.ilike.%${value}%,position_name_text.ilike.%${value}%,mandatory_technologies.ilike.%${value}%,preferred_cities.ilike.%${value}%`
        )
        .order("created_at", { ascending: false })
        .limit(100);
      setJrs(data || []);
      setLoading(false);
    }, 300);
  }, []);

  return (
    <div className="flex h-full flex-col">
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

      {/* Search */}
      <div className="flex items-center gap-3 border-b border-border px-6 py-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search JR number, position, skills, city..."
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            className="h-8 pl-9 text-sm bg-secondary/30"
          />
        </div>
        {loading && (
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>

      {/* JR List */}
      <ScrollArea className="flex-1">
        <div className="divide-y divide-border/50">
          {jrs.map((jr) => {
            const techs = formatTechs(jr.mandatory_technologies);

            return (
              <Link
                key={jr.id}
                href={`/jrs/${jr.id}`}
                className="group flex items-start gap-4 px-6 py-4 hover:bg-accent/30 transition-colors"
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
                    {jr.engagement_type && (
                      <span className="text-[10px] text-muted-foreground">
                        {jr.engagement_type}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-medium text-foreground truncate">
                    {jr.position_name_text || "Open Position"}
                  </p>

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

        {jrs.length === 0 && !loading && (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Search className="mb-3 h-8 w-8" />
            <p className="text-sm">No requisitions found</p>
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
