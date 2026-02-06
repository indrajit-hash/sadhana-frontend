"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/auth-context";
import type { EmailTemplate } from "@/lib/outreach-types";
import {
  TEMPLATE_CATEGORY_LABELS,
  TEMPLATE_VARIABLES,
  TEMPLATE_VARIABLE_CATEGORIES,
} from "@/lib/outreach-types";

const CATEGORY_COLORS: Record<string, string> = {
  screening: "bg-blue-500/15 text-blue-400 border-blue-500/20",
  rejection: "bg-red-500/15 text-red-400 border-red-500/20",
  interview: "bg-purple-500/15 text-purple-400 border-purple-500/20",
  offer: "bg-green-500/15 text-green-400 border-green-500/20",
  follow_up: "bg-amber-500/15 text-amber-400 border-amber-500/20",
  general: "bg-zinc-500/15 text-zinc-400 border-zinc-500/20",
};

interface FormState {
  name: string;
  subject: string;
  body: string;
  category: string;
}

const emptyForm: FormState = {
  name: "",
  subject: "",
  body: "",
  category: "general",
};

export function TemplatesClient({
  templates: initialTemplates,
}: {
  templates: EmailTemplate[];
}) {
  const user = useAuth();
  const supabase = createClient();
  const [templates, setTemplates] = useState(initialTemplates);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (t: EmailTemplate) => {
    setEditingId(t.id);
    setForm({
      name: t.name,
      subject: t.subject,
      body: t.body,
      category: t.category,
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.subject.trim() || !form.body.trim()) {
      toast.error("Name, subject, and body are required");
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        const { error } = await supabase
          .from("email_templates")
          .update({
            name: form.name.trim(),
            subject: form.subject.trim(),
            body: form.body.trim(),
            category: form.category,
          })
          .eq("id", editingId);
        if (error) throw error;
        setTemplates((prev) =>
          prev.map((t) =>
            t.id === editingId
              ? { ...t, name: form.name.trim(), subject: form.subject.trim(), body: form.body.trim(), category: form.category as EmailTemplate["category"] }
              : t
          )
        );
        toast.success("Template updated");
      } else {
        const { data, error } = await supabase
          .from("email_templates")
          .insert({
            organization_id: user.organizationId,
            name: form.name.trim(),
            subject: form.subject.trim(),
            body: form.body.trim(),
            category: form.category,
            created_by: user.id,
          })
          .select()
          .single();
        if (error) throw error;
        setTemplates((prev) => [...prev, data as EmailTemplate]);
        toast.success("Template created");
      }
      setDialogOpen(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save template");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const t = templates.find((t) => t.id === id);
    if (t?.is_default) {
      toast.error("Cannot delete default templates");
      return;
    }
    const { error } = await supabase
      .from("email_templates")
      .delete()
      .eq("id", id);
    if (error) {
      toast.error("Failed to delete template");
      return;
    }
    setTemplates((prev) => prev.filter((t) => t.id !== id));
    toast.success("Template deleted");
    if (editingId === id) setDialogOpen(false);
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Email Templates</h1>
          <p className="text-sm text-muted-foreground">
            {templates.length} template{templates.length !== 1 ? "s" : ""} available
          </p>
        </div>
        <Button size="sm" onClick={openCreate}>
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          New Template
        </Button>
      </div>

      {/* Template Grid */}
      {templates.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {templates.map((t) => (
            <Card key={t.id} className="group relative">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-sm font-medium truncate">{t.name}</h3>
                      {t.is_default && (
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                          Default
                        </Badge>
                      )}
                    </div>
                    <Badge
                      variant="outline"
                      className={`text-[10px] mb-2 ${CATEGORY_COLORS[t.category] || CATEGORY_COLORS.general}`}
                    >
                      {TEMPLATE_CATEGORY_LABELS[t.category] || t.category}
                    </Badge>
                    <p className="text-xs text-muted-foreground truncate">{t.subject}</p>
                    <p className="mt-1 text-xs text-muted-foreground/60 line-clamp-2">
                      {t.body.slice(0, 120)}...
                    </p>
                  </div>
                  <div className="flex gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => openEdit(t)}
                    >
                      <Pencil className="h-3 w-3" />
                    </Button>
                    {!t.is_default && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive"
                        onClick={() => handleDelete(t.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground border border-dashed border-border rounded-lg">
          <FileText className="mb-3 h-8 w-8 text-muted-foreground/40" />
          <p className="text-sm">No templates yet</p>
          <p className="text-xs mt-1 text-muted-foreground/60">
            Create your first email template to get started
          </p>
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Template" : "New Template"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">
                  Name
                </label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Follow-up After Call"
                  className="h-9"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">
                  Category
                </label>
                <Select
                  value={form.category}
                  onValueChange={(v) => setForm({ ...form, category: v })}
                >
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(TEMPLATE_CATEGORY_LABELS).map(([k, v]) => (
                      <SelectItem key={k} value={k}>
                        {v}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">
                Subject
              </label>
              <Input
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="e.g. Screening Call — {{position}} at {{company}}"
                className="h-9"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">
                Body
              </label>
              <textarea
                value={form.body}
                onChange={(e) => setForm({ ...form, body: e.target.value })}
                rows={12}
                placeholder="Hi {{candidate_name}},&#10;&#10;..."
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-y"
              />
              <div className="mt-2 space-y-2">
                {Object.entries(TEMPLATE_VARIABLE_CATEGORIES).map(([catKey, catLabel]) => {
                  const varsInCat = TEMPLATE_VARIABLES.filter((v) => v.category === catKey);
                  if (varsInCat.length === 0) return null;
                  return (
                    <div key={catKey}>
                      <span className="text-[10px] font-medium text-muted-foreground/60 uppercase tracking-wider">
                        {catLabel}
                      </span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {varsInCat.map((v) => (
                          <button
                            key={v.key}
                            type="button"
                            onClick={() =>
                              setForm({ ...form, body: form.body + `{{${v.key}}}` })
                            }
                            className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground hover:text-foreground transition-colors"
                            title={v.description}
                          >
                            {`{{${v.key}}}`}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <DialogFooter>
            {editingId && !templates.find((t) => t.id === editingId)?.is_default && (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => handleDelete(editingId)}
                className="mr-auto"
              >
                Delete
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : editingId ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
