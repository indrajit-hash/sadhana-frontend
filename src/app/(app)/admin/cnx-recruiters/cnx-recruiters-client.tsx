"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Archive, ArchiveRestore, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { createClient } from "@/lib/supabase/client";
import type { CnxRecruiter } from "@/lib/types";

const supabase = createClient();

export function CnxRecruitersClient({ recruiters: initial }: { recruiters: CnxRecruiter[] }) {
  const router = useRouter();
  const [recruiters, setRecruiters] = useState(initial);
  const [showArchived, setShowArchived] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CnxRecruiter | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState<"active" | "archived">("active");

  const filtered = showArchived ? recruiters : recruiters.filter((r) => r.status === "active");

  const openAdd = () => {
    setEditing(null);
    setName("");
    setEmail("");
    setPhone("");
    setStatus("active");
    setDialogOpen(true);
  };

  const openEdit = (r: CnxRecruiter) => {
    setEditing(r);
    setName(r.name);
    setEmail(r.email || "");
    setPhone(r.phone || "");
    setStatus(r.status);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error("Name is required");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        const { error } = await supabase
          .from("cnx_recruiters")
          .update({ name: name.trim(), email: email.trim() || null, phone: phone.trim() || null, status })
          .eq("id", editing.id);
        if (error) throw error;
        setRecruiters((prev) =>
          prev.map((r) =>
            r.id === editing.id
              ? { ...r, name: name.trim(), email: email.trim() || null, phone: phone.trim() || null, status }
              : r
          )
        );
        toast.success("Recruiter updated");
      } else {
        const { data, error } = await supabase
          .from("cnx_recruiters")
          .insert({ name: name.trim(), email: email.trim() || null, phone: phone.trim() || null })
          .select()
          .single();
        if (error) throw error;
        setRecruiters((prev) => [...prev, data as CnxRecruiter].sort((a, b) => a.name.localeCompare(b.name)));
        toast.success("Recruiter added");
      }
      setDialogOpen(false);
    } catch (err) {
      console.error(err);
      toast.error("Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (r: CnxRecruiter) => {
    const newStatus = r.status === "active" ? "archived" : "active";
    const { error } = await supabase
      .from("cnx_recruiters")
      .update({ status: newStatus })
      .eq("id", r.id);
    if (error) {
      toast.error("Failed to update status");
      return;
    }
    setRecruiters((prev) =>
      prev.map((rec) => (rec.id === r.id ? { ...rec, status: newStatus } : rec))
    );
    toast.success(newStatus === "archived" ? "Recruiter archived" : "Recruiter restored");
  };

  return (
    <div className="p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">CNX Recruiters</h1>
          <p className="text-sm text-muted-foreground">
            Manage Concentrix recruiter contacts ({filtered.length} {showArchived ? "total" : "active"})
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant={showArchived ? "secondary" : "outline"}
            size="sm"
            onClick={() => setShowArchived(!showArchived)}
          >
            {showArchived ? "Showing all" : "Show archived"}
          </Button>
          <Button size="sm" onClick={openAdd}>
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add Recruiter
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30 text-left text-xs text-muted-foreground">
              <th className="px-4 py-2.5 font-medium">Name</th>
              <th className="px-4 py-2.5 font-medium">Email</th>
              <th className="px-4 py-2.5 font-medium">Phone</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
              <th className="px-4 py-2.5 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No recruiters found
                </td>
              </tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-2.5 font-medium">{r.name}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">
                    {r.email ? (
                      <a href={`mailto:${r.email}`} className="hover:text-primary transition-colors">
                        {r.email}
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-muted-foreground">{r.phone || "—"}</td>
                  <td className="px-4 py-2.5">
                    <Badge
                      variant="outline"
                      className={
                        r.status === "active"
                          ? "bg-green-500/15 text-green-400 border-green-500/20"
                          : "bg-zinc-500/15 text-zinc-400 border-zinc-500/20"
                      }
                    >
                      {r.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => openEdit(r)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0"
                        onClick={() => toggleStatus(r)}
                        title={r.status === "active" ? "Archive" : "Restore"}
                      >
                        {r.status === "active" ? (
                          <Archive className="h-3.5 w-3.5" />
                        ) : (
                          <ArchiveRestore className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Recruiter" : "Add Recruiter"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label htmlFor="name" className="text-sm font-medium">Name *</label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-sm font-medium">Email</label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@concentrix.com" />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="phone" className="text-sm font-medium">Phone</label>
              <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number" />
            </div>
            {editing && (
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Status</label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={status === "active" ? "default" : "outline"}
                    onClick={() => setStatus("active")}
                  >
                    Active
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={status === "archived" ? "destructive" : "outline"}
                    onClick={() => setStatus("archived")}
                  >
                    Archived
                  </Button>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              {editing ? "Save" : "Add"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
