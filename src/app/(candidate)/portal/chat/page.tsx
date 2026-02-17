import { MessageSquare } from "lucide-react";

export default function AIChatPage() {
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-xl font-semibold text-foreground mb-2">AI Career Agent</h1>
      <p className="text-sm text-muted-foreground mb-6">Your personal career intelligence assistant.</p>
      <div className="rounded-lg border border-dashed border-border p-12 text-center">
        <MessageSquare className="h-8 w-8 mx-auto text-muted-foreground/40 mb-3" />
        <p className="text-sm text-muted-foreground">Coming in Phase 5</p>
        <p className="text-xs text-muted-foreground/60 mt-1">Conversational AI with career advice, market data, and service recommendations</p>
      </div>
    </div>
  );
}
