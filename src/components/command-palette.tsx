"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { LayoutDashboard, Users, Briefcase, BarChart3, Send, FileText, Shield, Search } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { createClient } from "@/lib/supabase/client";
import type { Candidate, JobRequisition } from "@/lib/types";

const supabase = createClient();

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [jrs, setJrs] = useState<JobRequisition[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
      // Number shortcuts for navigation
      if (!open && ["0", "1", "2", "3", "4", "5"].includes(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const target = e.target as HTMLElement;
        if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable) return;
        if (e.key === "0") router.push("/dashboard");
        if (e.key === "1") router.push("/candidates");
        if (e.key === "2") router.push("/jrs");
        if (e.key === "3") router.push("/analytics");
        if (e.key === "4") router.push("/outreach");
        if (e.key === "5") router.push("/admin");
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [open, router]);

  const search = useCallback(
    async (q: string) => {
      if (q.length < 2) {
        setCandidates([]);
        setJrs([]);
        return;
      }
      setLoading(true);
      const [candRes, jrRes] = await Promise.all([
        supabase
          .from("candidates")
          .select("id, full_name, first_name, email, city_of_residence, tech_stack")
          .or(
            `full_name.ilike.%${q}%,email.ilike.%${q}%,tech_stack.ilike.%${q}%,resume_text.ilike.%${q}%`
          )
          .limit(6),
        supabase
          .from("job_requisitions")
          .select("id, jr_number, position_name_text, mandatory_technologies")
          .or(
            `jr_number.ilike.%${q}%,position_name_text.ilike.%${q}%,mandatory_technologies.ilike.%${q}%`
          )
          .limit(4),
      ]);
      setCandidates((candRes.data as Candidate[]) || []);
      setJrs((jrRes.data as JobRequisition[]) || []);
      setLoading(false);
    },
    []
  );

  useEffect(() => {
    const timeout = setTimeout(() => search(query), 250);
    return () => clearTimeout(timeout);
  }, [query, search]);

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput
        placeholder="Search candidates, requisitions, resumes..."
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        <CommandEmpty>
          {loading ? "Searching..." : query.length < 2 ? "Type to search across 26K candidates..." : "No results found."}
        </CommandEmpty>

        {candidates.length > 0 && (
          <CommandGroup heading="Candidates">
            {candidates.map((c) => (
              <CommandItem
                key={c.id}
                value={`candidate-${c.id}`}
                onSelect={() => {
                  router.push(`/candidates/${c.id}`);
                  setOpen(false);
                }}
                className="flex items-center gap-3"
              >
                <Users className="h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="flex flex-col min-w-0">
                  <span className="truncate">
                    {c.full_name || c.first_name || c.email || "Unknown"}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {[c.city_of_residence, c.tech_stack?.split(",").slice(0, 3).join(", ")]
                      .filter(Boolean)
                      .join(" \u00b7 ")}
                  </span>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {jrs.length > 0 && (
          <CommandGroup heading="Requisitions">
            {jrs.map((jr) => (
              <CommandItem
                key={jr.id}
                value={`jr-${jr.id}`}
                onSelect={() => {
                  router.push(`/jrs/${jr.id}`);
                  setOpen(false);
                }}
                className="flex items-center gap-3"
              >
                <Briefcase className="h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="flex flex-col min-w-0">
                  <span className="truncate">
                    {jr.jr_number} &mdash; {jr.position_name_text || "Open Position"}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {jr.mandatory_technologies?.split(",").slice(0, 4).join(", ")}
                  </span>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        <CommandGroup heading="Navigation">
          <CommandItem
            onSelect={() => {
              router.push("/dashboard");
              setOpen(false);
            }}
          >
            <LayoutDashboard className="mr-2 h-4 w-4" />
            Dashboard
          </CommandItem>
          <CommandItem
            onSelect={() => {
              router.push("/candidates");
              setOpen(false);
            }}
          >
            <Users className="mr-2 h-4 w-4" />
            All Candidates
          </CommandItem>
          <CommandItem
            onSelect={() => {
              router.push("/jrs");
              setOpen(false);
            }}
          >
            <Briefcase className="mr-2 h-4 w-4" />
            All Requisitions
          </CommandItem>
          <CommandItem
            onSelect={() => {
              router.push("/analytics");
              setOpen(false);
            }}
          >
            <BarChart3 className="mr-2 h-4 w-4" />
            Recruiter Analytics
          </CommandItem>
          <CommandItem
            onSelect={() => {
              router.push("/outreach");
              setOpen(false);
            }}
          >
            <Send className="mr-2 h-4 w-4" />
            Outreach
          </CommandItem>
          <CommandItem
            onSelect={() => {
              router.push("/outreach/templates");
              setOpen(false);
            }}
          >
            <FileText className="mr-2 h-4 w-4" />
            Email Templates
          </CommandItem>
          <CommandItem
            onSelect={() => {
              router.push("/admin");
              setOpen(false);
            }}
          >
            <Shield className="mr-2 h-4 w-4" />
            Admin
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

export function SearchTrigger({ onClick }: { onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex h-8 w-64 items-center gap-2 rounded-md border border-input bg-secondary/50 px-3 text-sm text-muted-foreground transition-colors hover:bg-secondary"
    >
      <Search className="h-3.5 w-3.5" />
      <span className="flex-1 text-left">Search...</span>
      <kbd>K</kbd>
    </button>
  );
}
