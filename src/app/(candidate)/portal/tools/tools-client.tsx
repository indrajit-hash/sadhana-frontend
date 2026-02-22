"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileEdit,
  UserCheck,
  MessageCircleQuestion,
  Map,
  IndianRupee,
  Mic,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { SERVICE_CATALOG, formatPrice, type ServiceTool } from "@/lib/service-catalog";
import { cn } from "@/lib/utils";
import { PageTransition } from "@/components/page-transition";

const ICON_MAP: Record<string, React.ElementType> = {
  FileEdit,
  UserCheck,
  MessageCircleQuestion,
  Map,
  IndianRupee,
  Mic,
};

interface Order {
  id: string;
  service_type: string;
  status: string;
  created_at: string;
  delivered_at: string | null;
}

interface ToolsClientProps {
  currency: "inr" | "usd";
  orders: Order[];
  hasResume: boolean;
  hasTechStack: boolean;
}

export function ToolsClient({
  currency,
  orders,
  hasResume,
  hasTechStack,
}: ToolsClientProps) {
  const router = useRouter();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [inputModalTool, setInputModalTool] = useState<ServiceTool | null>(null);
  const [inputData, setInputData] = useState<Record<string, string>>({});

  const handlePurchase = async (tool: ServiceTool) => {
    // Check if additional input is needed
    const needsInput = tool.inputFields.some(
      (f) =>
        f === "target_role" ||
        f === "dream_role" ||
        f === "offer_details" ||
        f === "linkedin_url" ||
        f === "linkedin_content"
    );

    if (needsInput && !inputModalTool) {
      setInputModalTool(tool);
      return;
    }

    setLoadingId(tool.id);
    try {
      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: tool.id,
          inputData,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Checkout failed");
      }

      const { clientSecret } = await res.json();
      router.push(
        `/portal/tools/checkout?client_secret=${encodeURIComponent(clientSecret)}`
      );
    } catch (err) {
      console.error("Checkout error:", err);
      toast.error(
        err instanceof Error ? err.message : "Failed to start checkout"
      );
    } finally {
      setLoadingId(null);
      setInputModalTool(null);
      setInputData({});
    }
  };

  const getOrderStatus = (toolId: string): Order | undefined => {
    return orders.find(
      (o) => o.service_type === toolId && o.status === "delivered"
    );
  };

  return (
    <PageTransition>
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-foreground">
          Career Tools
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          AI-powered tools to accelerate your job search. Each tool uses your
          profile and market data for personalized results.
        </p>
      </div>

      {!hasResume && (
        <div className="mb-4 rounded-lg bg-amber-500/10 border border-amber-500/20 p-3 text-sm text-amber-700 dark:text-amber-400">
          Upload your resume at{" "}
          <a href="/portal/profile" className="underline font-medium">
            My Profile
          </a>{" "}
          for better results from Career Tools.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {SERVICE_CATALOG.map((tool) => {
          const Icon = ICON_MAP[tool.icon] || FileEdit;
          const delivered = getOrderStatus(tool.id);
          const isLoading = loadingId === tool.id;

          return (
            <div
              key={tool.id}
              className="rounded-lg border border-border bg-card p-5 flex flex-col"
            >
              <div className="flex items-start gap-3 mb-3">
                <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Icon className="h-4.5 w-4.5 text-primary" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-foreground">
                    {tool.name}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {tool.description}
                  </p>
                </div>
              </div>

              <p className="text-xs text-muted-foreground mb-4 flex-1">
                {tool.longDescription}
              </p>

              <div className="flex items-center justify-between mt-auto pt-3 border-t border-border">
                <span className="text-base font-semibold text-foreground">
                  {formatPrice(
                    currency === "inr" ? tool.priceInr : tool.priceUsd,
                    currency
                  )}
                </span>

                {delivered ? (
                  <button
                    onClick={() =>
                      router.push(`/portal/tools/orders/${delivered.id}`)
                    }
                    className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    View Result
                  </button>
                ) : (
                  <button
                    onClick={() => handlePurchase(tool)}
                    disabled={isLoading}
                    className={cn(
                      "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                      "bg-primary text-primary-foreground hover:bg-primary/90",
                      "disabled:opacity-50 disabled:pointer-events-none"
                    )}
                  >
                    {isLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <>
                        Get This Tool
                        <ArrowRight className="h-3 w-3" />
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Past orders section */}
      {orders.length > 0 && (
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-foreground mb-3">
            Your Orders
          </h2>
          <div className="space-y-2">
            {orders.map((order) => {
              const tool = SERVICE_CATALOG.find(
                (s) => s.id === order.service_type
              );
              return (
                <div
                  key={order.id}
                  className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {tool?.name || order.service_type}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(order.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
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
                    {order.status === "delivered" && (
                      <button
                        onClick={() =>
                          router.push(`/portal/tools/orders/${order.id}`)
                        }
                        className="text-xs text-primary hover:underline"
                      >
                        View
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Input modal */}
      {inputModalTool && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-lg p-6 max-w-md w-full shadow-lg">
            <h3 className="text-lg font-semibold text-foreground mb-1">
              {inputModalTool.name}
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              Provide details to personalize your result.
            </p>

            <div className="space-y-3">
              {inputModalTool.inputFields
                .filter(
                  (f) =>
                    f !== "resume_text" // auto-injected from profile
                )
                .map((field) => (
                  <div key={field}>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      {field
                        .replace(/_/g, " ")
                        .replace(/\b\w/g, (c) => c.toUpperCase())}
                    </label>
                    {field === "offer_details" ||
                    field === "linkedin_content" ? (
                      <textarea
                        value={inputData[field] || ""}
                        onChange={(e) =>
                          setInputData((prev) => ({
                            ...prev,
                            [field]: e.target.value,
                          }))
                        }
                        rows={3}
                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        placeholder={
                          field === "offer_details"
                            ? "e.g., Offered 18 LPA for Senior Frontend Developer at XYZ Corp..."
                            : "Paste your LinkedIn About section and experience..."
                        }
                      />
                    ) : (
                      <input
                        type="text"
                        value={inputData[field] || ""}
                        onChange={(e) =>
                          setInputData((prev) => ({
                            ...prev,
                            [field]: e.target.value,
                          }))
                        }
                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        placeholder={
                          field === "target_role"
                            ? "e.g., Senior React Developer"
                            : field === "dream_role"
                              ? "e.g., Engineering Manager"
                              : field === "linkedin_url"
                                ? "e.g., linkedin.com/in/yourprofile"
                                : ""
                        }
                      />
                    )}
                  </div>
                ))}
            </div>

            <div className="flex gap-2 mt-4">
              <button
                onClick={() => {
                  setInputModalTool(null);
                  setInputData({});
                }}
                className="flex-1 rounded-md border border-border px-3 py-2 text-sm text-foreground hover:bg-accent transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handlePurchase(inputModalTool)}
                disabled={loadingId === inputModalTool.id}
                className="flex-1 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {loadingId === inputModalTool.id ? (
                  <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                ) : (
                  "Continue to Payment"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </PageTransition>
  );
}
