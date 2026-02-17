import { Briefcase } from "lucide-react";

export default function JobMatchesPage() {
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-xl font-semibold text-foreground mb-2">Job Matches</h1>
      <p className="text-sm text-muted-foreground mb-6">AI-matched jobs based on your profile.</p>
      <div className="rounded-lg border border-dashed border-border p-12 text-center">
        <Briefcase className="h-8 w-8 mx-auto text-muted-foreground/40 mb-3" />
        <p className="text-sm text-muted-foreground">Coming in Phase 3</p>
        <p className="text-xs text-muted-foreground/60 mt-1">Job matching with AI scores and gap analysis</p>
      </div>
    </div>
  );
}
