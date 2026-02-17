import { FileText } from "lucide-react";

export default function ApplicationsPage() {
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-xl font-semibold text-foreground mb-2">My Applications</h1>
      <p className="text-sm text-muted-foreground mb-6">Track your application progress.</p>
      <div className="rounded-lg border border-dashed border-border p-12 text-center">
        <FileText className="h-8 w-8 mx-auto text-muted-foreground/40 mb-3" />
        <p className="text-sm text-muted-foreground">Coming in Phase 3</p>
        <p className="text-xs text-muted-foreground/60 mt-1">Application timeline with status tracking</p>
      </div>
    </div>
  );
}
