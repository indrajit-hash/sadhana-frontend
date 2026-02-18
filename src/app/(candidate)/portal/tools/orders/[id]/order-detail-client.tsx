"use client";

import { ArrowLeft, Download, Clock, CheckCircle2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { cn } from "@/lib/utils";

interface OrderDetailClientProps {
  order: {
    id: string;
    service_type: string;
    status: string;
    amount: number;
    currency: string;
    created_at: string;
    delivered_at: string | null;
  };
  deliverable: {
    content: string;
    content_type: string;
    created_at: string;
  } | null;
  toolName: string;
  formattedPrice: string;
}

export function OrderDetailClient({
  order,
  deliverable,
  toolName,
  formattedPrice,
}: OrderDetailClientProps) {
  const handleCopy = () => {
    if (deliverable) {
      navigator.clipboard.writeText(deliverable.content);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <a
        href="/portal/tools"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Career Tools
      </a>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-foreground">{toolName}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {formattedPrice} &middot;{" "}
            {new Date(order.created_at).toLocaleDateString()}
          </p>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
            order.status === "delivered"
              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
              : order.status === "failed"
                ? "bg-red-500/15 text-red-600 dark:text-red-400"
                : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
          )}
        >
          {order.status === "delivered" ? (
            <CheckCircle2 className="h-3 w-3" />
          ) : (
            <Clock className="h-3 w-3" />
          )}
          {order.status}
        </span>
      </div>

      {deliverable ? (
        <div className="rounded-lg border border-border bg-card">
          <div className="flex items-center justify-between px-5 py-3 border-b border-border">
            <span className="text-sm font-medium text-foreground">
              Your Result
            </span>
            <button
              onClick={handleCopy}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <Download className="h-3.5 w-3.5 inline mr-1" />
              Copy to clipboard
            </button>
          </div>
          <div className="px-5 py-4">
            <div className="prose prose-sm dark:prose-invert max-w-none [&>p]:my-2 [&>ul]:my-2 [&>ol]:my-2 [&>h1]:text-lg [&>h2]:text-base [&>h3]:text-sm">
              <ReactMarkdown>{deliverable.content}</ReactMarkdown>
            </div>
          </div>
        </div>
      ) : order.status === "processing" || order.status === "paid" ? (
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <Clock className="h-8 w-8 text-muted-foreground mx-auto mb-3 animate-pulse" />
          <p className="text-sm text-muted-foreground">
            Your result is being generated. This page will update automatically.
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <p className="text-sm text-muted-foreground">
            No result available. Contact support if you believe this is an
            error.
          </p>
        </div>
      )}
    </div>
  );
}
