"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

export default function NewCandidatePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    city_of_residence: "",
    country_of_residence: "",
    years_experience: "",
    current_ctc_lpa: "",
    tech_stack: "",
    linkedin_url: "",
    highest_qualification: "",
    about_self: "",
    source_name: "Manual Entry",
  });

  const set = (field: string, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name.trim()) {
      toast.error("Name is required");
      return;
    }
    setLoading(true);

    const payload: any = {
      full_name: form.full_name.trim(),
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      city_of_residence: form.city_of_residence.trim() || null,
      country_of_residence: form.country_of_residence.trim() || null,
      years_experience: form.years_experience
        ? parseFloat(form.years_experience)
        : null,
      current_ctc_lpa: form.current_ctc_lpa
        ? parseFloat(form.current_ctc_lpa)
        : null,
      tech_stack: form.tech_stack.trim() || null,
      linkedin_url: form.linkedin_url.trim() || null,
      highest_qualification: form.highest_qualification.trim() || null,
      about_self: form.about_self.trim() || null,
      source_name: form.source_name,
      general_status: "New",
    };

    const { data, error } = await supabase
      .from("candidates")
      .insert(payload)
      .select("id")
      .single();

    setLoading(false);

    if (error) {
      toast.error(`Failed to create candidate: ${error.message}`);
      return;
    }

    toast.success("Candidate created");
    router.push(`/candidates/${data.id}`);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-border px-6 py-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/candidates">
            <ArrowLeft className="mr-1 h-4 w-4" />
            Back
          </Link>
        </Button>
        <Separator orientation="vertical" className="h-5" />
        <h1 className="text-base font-semibold">Add Candidate</h1>
      </div>

      <div className="flex-1 overflow-auto">
        <form
          onSubmit={handleSubmit}
          className="mx-auto max-w-2xl space-y-6 px-6 py-6"
        >
          {/* Basic info */}
          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
              Basic Information
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 sm:col-span-1">
                <label className="text-xs text-muted-foreground mb-1 block">
                  Full Name *
                </label>
                <Input
                  value={form.full_name}
                  onChange={(e) => set("full_name", e.target.value)}
                  placeholder="John Doe"
                  className="h-9 bg-secondary/30"
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="text-xs text-muted-foreground mb-1 block">
                  Email
                </label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                  placeholder="john@example.com"
                  className="h-9 bg-secondary/30"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Phone
                </label>
                <Input
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  placeholder="+91 98765 43210"
                  className="h-9 bg-secondary/30"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  LinkedIn URL
                </label>
                <Input
                  value={form.linkedin_url}
                  onChange={(e) => set("linkedin_url", e.target.value)}
                  placeholder="https://linkedin.com/in/..."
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
                  City
                </label>
                <Input
                  value={form.city_of_residence}
                  onChange={(e) => set("city_of_residence", e.target.value)}
                  placeholder="Bangalore"
                  className="h-9 bg-secondary/30"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Country
                </label>
                <Input
                  value={form.country_of_residence}
                  onChange={(e) => set("country_of_residence", e.target.value)}
                  placeholder="India"
                  className="h-9 bg-secondary/30"
                />
              </div>
            </div>
          </div>

          {/* Professional */}
          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
              Professional
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Years of Experience
                </label>
                <Input
                  type="number"
                  step="0.5"
                  value={form.years_experience}
                  onChange={(e) => set("years_experience", e.target.value)}
                  placeholder="5"
                  className="h-9 bg-secondary/30"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Current CTC (LPA)
                </label>
                <Input
                  type="number"
                  step="0.1"
                  value={form.current_ctc_lpa}
                  onChange={(e) => set("current_ctc_lpa", e.target.value)}
                  placeholder="12.5"
                  className="h-9 bg-secondary/30"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Highest Qualification
                </label>
                <Input
                  value={form.highest_qualification}
                  onChange={(e) => set("highest_qualification", e.target.value)}
                  placeholder="B.Tech Computer Science"
                  className="h-9 bg-secondary/30"
                />
              </div>
            </div>
            <div className="mt-4">
              <label className="text-xs text-muted-foreground mb-1 block">
                Tech Stack (comma-separated)
              </label>
              <Input
                value={form.tech_stack}
                onChange={(e) => set("tech_stack", e.target.value)}
                placeholder="React, Node.js, TypeScript, PostgreSQL"
                className="h-9 bg-secondary/30"
              />
            </div>
          </div>

          {/* About */}
          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
              Additional
            </h3>
            <label className="text-xs text-muted-foreground mb-1 block">
              About / Notes
            </label>
            <textarea
              value={form.about_self}
              onChange={(e) => set("about_self", e.target.value)}
              placeholder="Brief summary about the candidate..."
              rows={3}
              className="w-full rounded-md border border-input bg-secondary/30 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" type="button" asChild>
              <Link href="/candidates">Cancel</Link>
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Candidate
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
