"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";

const supabase = createClient();

export default function NewJRPage() {
  const router = useRouter();
  const auth = useAuth();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    jr_number: "",
    position_name_text: "",
    min_years_exp: "",
    comp_range: "",
    num_open_positions: "1",
    preferred_cities: "",
    preferred_countries: "",
    engagement_type: "",
    mandatory_technologies: "",
    optional_technologies: "",
    jd_details: "",
    hiring_industry_type: "",
  });

  const set = (field: string, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.position_name_text.trim()) {
      toast.error("Position name is required");
      return;
    }
    setLoading(true);

    const payload: any = {
      organization_id: auth.organizationId,
      jr_number: form.jr_number.trim() || null,
      position_name_text: form.position_name_text.trim(),
      min_years_exp: form.min_years_exp
        ? parseFloat(form.min_years_exp)
        : null,
      comp_range: form.comp_range.trim() || null,
      num_open_positions: form.num_open_positions
        ? parseInt(form.num_open_positions)
        : 1,
      preferred_cities: form.preferred_cities.trim() || null,
      preferred_countries: form.preferred_countries.trim() || null,
      engagement_type: form.engagement_type.trim() || null,
      mandatory_technologies: form.mandatory_technologies.trim() || null,
      optional_technologies: form.optional_technologies.trim() || null,
      jd_details: form.jd_details.trim() || null,
      hiring_industry_type: form.hiring_industry_type.trim() || null,
    };

    const { data, error } = await supabase
      .from("job_requisitions")
      .insert(payload)
      .select("id")
      .single();

    setLoading(false);

    if (error) {
      toast.error(`Failed to create JR: ${error.message}`);
      return;
    }

    // Log creation activity
    await supabase.from("activity_log").insert({
      organization_id: auth.organizationId,
      entity_type: "job_requisition",
      entity_id: data.id,
      event_type: "created",
      actor_id: auth.id ?? null,
    });

    toast.success("Requisition created");
    router.push(`/jrs/${data.id}`);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-border px-6 py-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/jrs">
            <ArrowLeft className="mr-1 h-4 w-4" />
            Back
          </Link>
        </Button>
        <Separator orientation="vertical" className="h-5" />
        <h1 className="text-base font-semibold tracking-tight">New Requisition</h1>
      </div>

      <div className="flex-1 overflow-auto">
        <form
          onSubmit={handleSubmit}
          className="mx-auto max-w-2xl space-y-6 px-6 py-6"
        >
          {/* Basic */}
          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
              Basic Information
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  JR Number
                </label>
                <Input
                  value={form.jr_number}
                  onChange={(e) => set("jr_number", e.target.value)}
                  placeholder="JR-2026-001"
                  className="h-9 bg-secondary/30"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Position Name *
                </label>
                <Input
                  value={form.position_name_text}
                  onChange={(e) => set("position_name_text", e.target.value)}
                  placeholder="Senior React Developer"
                  className="h-9 bg-secondary/30"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Engagement Type
                </label>
                <Input
                  value={form.engagement_type}
                  onChange={(e) => set("engagement_type", e.target.value)}
                  placeholder="Full-time, Contract, etc."
                  className="h-9 bg-secondary/30"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Industry
                </label>
                <Input
                  value={form.hiring_industry_type}
                  onChange={(e) => set("hiring_industry_type", e.target.value)}
                  placeholder="IT, BPO, etc."
                  className="h-9 bg-secondary/30"
                />
              </div>
            </div>
          </div>

          {/* Requirements */}
          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
              Requirements
            </h3>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Min Experience (years)
                </label>
                <Input
                  type="number"
                  step="0.5"
                  value={form.min_years_exp}
                  onChange={(e) => set("min_years_exp", e.target.value)}
                  placeholder="3"
                  className="h-9 bg-secondary/30"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Compensation Range
                </label>
                <Input
                  value={form.comp_range}
                  onChange={(e) => set("comp_range", e.target.value)}
                  placeholder="12-18 LPA"
                  className="h-9 bg-secondary/30"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Open Positions
                </label>
                <Input
                  type="number"
                  value={form.num_open_positions}
                  onChange={(e) => set("num_open_positions", e.target.value)}
                  className="h-9 bg-secondary/30"
                />
              </div>
            </div>
          </div>

          {/* Location */}
          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
              Location
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Preferred Cities (comma-separated)
                </label>
                <Input
                  value={form.preferred_cities}
                  onChange={(e) => set("preferred_cities", e.target.value)}
                  placeholder="Bangalore, Hyderabad, Pune"
                  className="h-9 bg-secondary/30"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Preferred Countries
                </label>
                <Input
                  value={form.preferred_countries}
                  onChange={(e) => set("preferred_countries", e.target.value)}
                  placeholder="India"
                  className="h-9 bg-secondary/30"
                />
              </div>
            </div>
          </div>

          {/* Technologies */}
          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
              Technologies
            </h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Mandatory (comma-separated)
                </label>
                <Input
                  value={form.mandatory_technologies}
                  onChange={(e) =>
                    set("mandatory_technologies", e.target.value)
                  }
                  placeholder="React, TypeScript, Node.js"
                  className="h-9 bg-secondary/30"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Optional (comma-separated)
                </label>
                <Input
                  value={form.optional_technologies}
                  onChange={(e) =>
                    set("optional_technologies", e.target.value)
                  }
                  placeholder="GraphQL, Docker, AWS"
                  className="h-9 bg-secondary/30"
                />
              </div>
            </div>
          </div>

          {/* JD */}
          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
              Job Description
            </h3>
            <textarea
              value={form.jd_details}
              onChange={(e) => set("jd_details", e.target.value)}
              placeholder="Full job description and requirements..."
              rows={6}
              className="w-full rounded-md border border-input bg-secondary/30 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" type="button" asChild>
              <Link href="/jrs">Cancel</Link>
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Requisition
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
