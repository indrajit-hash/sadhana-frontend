"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";

export default function CheckoutReturnPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const sessionId = searchParams.get("session_id");
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading"
  );

  useEffect(() => {
    if (!sessionId) {
      setStatus("error");
      return;
    }

    let attempts = 0;
    const poll = setInterval(async () => {
      attempts++;
      try {
        const res = await fetch(
          `/api/payments/status?session_id=${encodeURIComponent(sessionId)}`
        );
        if (res.ok) {
          const data = await res.json();
          if (data.status === "delivered") {
            clearInterval(poll);
            setStatus("success");
            setTimeout(() => {
              router.push(`/portal/tools/orders/${data.orderId}`);
            }, 2000);
          } else if (data.status === "failed") {
            clearInterval(poll);
            setStatus("error");
          }
        }
      } catch {
        // Keep polling
      }
      if (attempts > 60) {
        clearInterval(poll);
        setStatus("success");
      }
    }, 3000);

    return () => clearInterval(poll);
  }, [sessionId, router]);

  return (
    <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] text-center px-6">
      {status === "loading" && (
        <>
          <Loader2 className="h-10 w-10 text-primary animate-spin mb-4" />
          <h1 className="text-lg font-semibold text-foreground mb-1">
            Generating your result...
          </h1>
          <p className="text-sm text-muted-foreground max-w-sm">
            Payment confirmed. Our AI is creating your personalized deliverable.
            This usually takes 30-60 seconds.
          </p>
        </>
      )}

      {status === "success" && (
        <>
          <CheckCircle2 className="h-10 w-10 text-emerald-500 mb-4" />
          <h1 className="text-lg font-semibold text-foreground mb-1">
            Your result is ready!
          </h1>
          <p className="text-sm text-muted-foreground">
            Redirecting you now...
          </p>
        </>
      )}

      {status === "error" && (
        <>
          <XCircle className="h-10 w-10 text-red-500 mb-4" />
          <h1 className="text-lg font-semibold text-foreground mb-1">
            Something went wrong
          </h1>
          <p className="text-sm text-muted-foreground mb-4">
            Your payment was received but generation failed. Please contact
            support.
          </p>
          <button
            onClick={() => router.push("/portal/tools")}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Back to Career Tools
          </button>
        </>
      )}
    </div>
  );
}
