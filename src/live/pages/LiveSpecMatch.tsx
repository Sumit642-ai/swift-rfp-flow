import { useCallback, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Check, DollarSign, FileSpreadsheet, FileText, RefreshCw, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SpecMatch } from "../../../shared/schemas";
import { apiPost } from "../api";
import { updateWorkspace, useCurrentWorkspace, useLive } from "../store";
import { EmptyState, ErrorCard, LiveShell, LoadingCard, NoTender, TenderSubtitle, useAsyncStep } from "../ui";

const statusStyle = {
  matched: { cls: "bg-success/10 text-success", icon: Check, label: "Matched", pct: "text-success" },
  partial: { cls: "bg-warning/10 text-warning", icon: AlertTriangle, label: "Partial", pct: "text-warning" },
  missing: { cls: "bg-destructive/10 text-destructive", icon: X, label: "Missing", pct: "text-destructive" },
};

const LiveSpecMatch = () => {
  const navigate = useNavigate();
  const ws = useCurrentWorkspace();
  const catalog = useLive((s) => s.profile?.catalog ?? []);
  const autoRan = useRef(false);

  const step = useAsyncStep(
    useCallback(async () => {
      if (!ws?.analysis) return;
      const res = await apiPost<SpecMatch>("/api/spec-match", {
        tenderId: ws.tender.id,
        technical_specs: ws.analysis.technical_specs,
        quantities: ws.analysis.quantities,
        catalog,
      });
      updateWorkspace(ws.tender.id, (w) => ({
        ...w,
        specMatch: { ...res, generatedAt: new Date().toISOString(), catalogSize: catalog.length },
        pricing: null, // line items changed; pricing starts again from the new matches
      }));
    }, [ws, catalog]),
  );

  const canRun = !!ws?.analysis && catalog.length > 0 && ws.analysis.technical_specs.length > 0;
  useEffect(() => {
    if (canRun && !ws?.specMatch && !autoRan.current) {
      autoRan.current = true;
      step.run();
    }
  }, [canRun, ws?.specMatch, step]);

  if (!ws?.analysis) return <LiveShell><NoTender /></LiveShell>;

  const header = (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold">Spec-Match & Technical Analysis</h1>
        <TenderSubtitle client={ws.tender.client} title={ws.tender.title} />
      </div>
      {ws.specMatch && (
        <Button variant="outline" size="sm" onClick={() => step.run()} disabled={step.status === "loading"}>
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
          Re-run match
        </Button>
      )}
    </div>
  );

  if (!catalog.length) {
    return (
      <LiveShell>
        {header}
        <EmptyState
          icon={FileSpreadsheet}
          title="Upload your SKU catalog"
          body="Spec-match compares the tender's technical specs with your products. Upload a CSV (sku, name, specs, unit_cost) in Company Profile."
          action={<Button variant="cta" onClick={() => navigate("/company-profile")}>Open Company Profile</Button>}
        />
      </LiveShell>
    );
  }

  if (!ws.analysis.technical_specs.length) {
    return (
      <LiveShell>
        {header}
        <EmptyState title="No technical specifications found" body="The analysis didn't find technical requirements in this tender, so there is nothing to match." />
      </LiveShell>
    );
  }

  const sm = ws.specMatch;
  const counts = sm ? { matched: 0, partial: 0, missing: 0, ...Object.fromEntries(["matched", "partial", "missing"].map((k) => [k, sm.rows.filter((r) => r.status === k).length])) } : null;

  return (
    <LiveShell>
      {header}
      {step.status === "loading" && (
        <LoadingCard title="Matching requirements to your catalog…" detail={`${ws.analysis.technical_specs.length} requirements × ${catalog.length} SKUs. Usually 15–40 seconds.`} />
      )}
      {step.status === "error" && step.error && <ErrorCard message={step.error} onRetry={() => step.run()} />}

      {sm && (
        <>
          <div className="section-card p-0 overflow-hidden">
            <div className="p-4 border-b border-border bg-muted/30 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-medium">Requirements Analysis</h2>
              {counts && (
                <span className="text-xs text-muted-foreground">
                  {counts.matched} matched · {counts.partial} partial · {counts.missing} missing
                </span>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Requirement</th>
                    <th>Matched SKU</th>
                    <th>Match %</th>
                    <th>Status</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {sm.rows.map((row, i) => {
                    const st = statusStyle[row.status];
                    const sku = catalog.find((s) => s.sku === row.matched_sku);
                    return (
                      <tr key={i} className="hover:bg-muted/30 transition-colors align-top">
                        <td className="font-medium max-w-sm">{row.requirement}</td>
                        <td>
                          {sku ? (
                            <div>
                              <div className="font-mono text-xs">{sku.sku}</div>
                              <div className="text-xs text-muted-foreground">{sku.name}</div>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td>
                          <span className={`font-mono ${st.pct}`}>{row.match_percent}%</span>
                        </td>
                        <td>
                          <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded text-xs font-medium ${st.cls}`}>
                            <st.icon className="w-3 h-3" />
                            {st.label}
                          </span>
                        </td>
                        <td className="text-muted-foreground text-sm max-w-sm">{row.note}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="section-card">
            <h2 className="font-medium mb-3">AI Notes</h2>
            <div className="bg-muted/50 border border-border rounded-md p-4">
              <p className="text-sm text-foreground">{sm.notes}</p>
            </div>
          </div>
        </>
      )}

      <div className="flex flex-wrap gap-3">
        <Button variant="cta" onClick={() => navigate("/pricing")} disabled={!sm}>
          <DollarSign className="w-4 h-4 mr-2" />
          Send to Pricing
        </Button>
        <Button variant="outline" onClick={() => navigate("/compliance")}>
          <ShieldCheck className="w-4 h-4 mr-2" />
          Send to Compliance
        </Button>
        <Button variant="outline" onClick={() => navigate("/summary")}>
          <FileText className="w-4 h-4 mr-2" />
          Back to Summary
        </Button>
      </div>
    </LiveShell>
  );
};

export default LiveSpecMatch;
