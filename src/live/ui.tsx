import { useCallback, useRef, useState, type ComponentType, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Building2, Loader2, RefreshCw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import Header from "@/components/Header";
import AppFooter from "@/components/AppFooter";
import { useAppMode } from "./store";
import { errorMessage } from "./api";

/** Route a page to its Live implementation when Live mode is on; Demo stays untouched. */
export function withLiveMode(Demo: ComponentType, Live: ComponentType): ComponentType {
  const Wrapped = () => (useAppMode() === "live" ? <Live /> : <Demo />);
  Wrapped.displayName = `WithLiveMode(${Demo.displayName ?? Demo.name})`;
  return Wrapped;
}

export function LiveShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 p-6 animate-fade-in">
        <div className={`${wide ? "max-w-7xl" : "max-w-6xl"} mx-auto space-y-6`}>{children}</div>
      </main>
      <AppFooter />
    </div>
  );
}

export function LoadingCard({ title, detail }: { title: string; detail?: string }) {
  return (
    <div className="section-card flex items-center gap-4" role="status" aria-live="polite">
      <Loader2 className="w-6 h-6 animate-spin text-primary flex-shrink-0" />
      <div>
        <p className="font-medium">{title}</p>
        {detail && <p className="text-sm text-muted-foreground">{detail}</p>}
      </div>
    </div>
  );
}

export function ErrorCard({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="section-card border-destructive/30 bg-destructive/5 flex items-start justify-between gap-4" role="alert">
      <div className="flex gap-3">
        <AlertTriangle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
        <p className="text-sm">{message}</p>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
          Retry
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon = Search, title, body, action }: { icon?: ComponentType<{ className?: string }>; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="section-card flex flex-col items-center text-center py-12">
      <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mb-4">
        <Icon className="w-7 h-7 text-muted-foreground" />
      </div>
      <h2 className="text-lg font-semibold mb-1">{title}</h2>
      <p className="text-sm text-muted-foreground max-w-md mb-5">{body}</p>
      {action}
    </div>
  );
}

export function NeedsProfile({ what = "this step" }: { what?: string }) {
  const navigate = useNavigate();
  return (
    <EmptyState
      icon={Building2}
      title="Set up your company profile"
      body={`Live mode uses your company profile for ${what}. It takes about two minutes.`}
      action={<Button variant="cta" onClick={() => navigate("/company-profile")}>Open Company Profile</Button>}
    />
  );
}

export function NoTender() {
  const navigate = useNavigate();
  return (
    <EmptyState
      title="No tender analysed yet"
      body="Upload a tender PDF or scan public portals, then click Analyze."
      action={<Button variant="cta" onClick={() => navigate("/rfp-discovery")}>Go to Discovery</Button>}
    />
  );
}

export function TenderSubtitle({ client, title }: { client: string; title: string }) {
  return (
    <p className="text-sm text-muted-foreground mt-1">
      {client} — {title}
    </p>
  );
}

type AsyncState = { status: "idle" | "loading" | "error" | "done"; error: string | null };

/** Run an async step with loading/error state; ignores results from superseded runs. */
export function useAsyncStep<A extends unknown[]>(fn: (...args: A) => Promise<void>) {
  const [state, setState] = useState<AsyncState>({ status: "idle", error: null });
  const runId = useRef(0);
  const run = useCallback(
    async (...args: A) => {
      const id = ++runId.current;
      setState({ status: "loading", error: null });
      try {
        await fn(...args);
        if (id === runId.current) setState({ status: "done", error: null });
      } catch (err) {
        if (id === runId.current) setState({ status: "error", error: errorMessage(err) });
      }
    },
    [fn],
  );
  return { ...state, run };
}
