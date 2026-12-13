import { useCallback, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Ban, Check, FileText, HelpCircle, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ComplianceResult } from "../../../shared/schemas";
import { apiPost } from "../api";
import { isProfileReady, profileSummary, updateWorkspace, useCurrentWorkspace, useLive } from "../store";
import { ErrorCard, LiveShell, LoadingCard, NeedsProfile, NoTender, TenderSubtitle, useAsyncStep } from "../ui";

const itemStyle = {
  present: { box: "bg-success/5 border-success/20", dot: "bg-success/10", icon: <Check className="w-4 h-4 text-success" />, label: "Present" },
  missing: { box: "bg-destructive/5 border-destructive/20", dot: "bg-destructive/10", icon: <X className="w-4 h-4 text-destructive" />, label: "Missing" },
  unclear: { box: "bg-warning/5 border-warning/20", dot: "bg-warning/10", icon: <HelpCircle className="w-4 h-4 text-warning" />, label: "Check" },
};
const riskStyle = {
  low: "bg-success/10 border-success/20 text-success",
  medium: "bg-warning/10 border-warning/20 text-warning",
  high: "bg-destructive/10 border-destructive/20 text-destructive",
};

const LiveCompliance = () => {
  const navigate = useNavigate();
  const ws = useCurrentWorkspace();
  const profile = useLive((s) => s.profile);
  const autoRan = useRef(false);

  const step = useAsyncStep(
    useCallback(async () => {
      if (!ws?.analysis || !isProfileReady(profile)) return;
      const a = ws.analysis;
      const res = await apiPost<ComplianceResult>("/api/compliance", {
        tenderId: ws.tender.id,
        required_documents: a.required_documents,
        eligibility_criteria: a.eligibility_criteria,
        disqualification_clauses: a.disqualification_clauses,
        profile: profileSummary(profile),
      });
      updateWorkspace(ws.tender.id, (w) => ({ ...w, compliance: { ...res, generatedAt: new Date().toISOString() } }));
    }, [ws, profile]),
  );

  const ready = !!ws?.analysis && isProfileReady(profile);
  useEffect(() => {
    if (ready && !ws?.compliance && !autoRan.current) {
      autoRan.current = true;
      step.run();
    }
  }, [ready, ws?.compliance, step]);

  if (!ws?.analysis) return <LiveShell><NoTender /></LiveShell>;
  if (!isProfileReady(profile)) return <LiveShell><NeedsProfile what="the compliance check" /></LiveShell>;

  const c = ws.compliance;
  const docs = c?.items.filter((i) => i.kind === "document") ?? [];
  const elig = c?.items.filter((i) => i.kind === "eligibility") ?? [];

  const renderItems = (items: typeof docs) =>
    items.map((item, idx) => {
      const st = itemStyle[item.status];
      return (
        <div key={idx} className={`flex items-start justify-between gap-4 p-4 rounded-lg border ${st.box}`}>
          <div className="flex items-start gap-3">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${st.dot}`}>{st.icon}</div>
            <div>
              <span className="font-medium">{item.item}</span>
              <p className="text-sm text-muted-foreground">
                {item.matched_company_doc ? `${item.matched_company_doc}. ` : ""}
                {item.note}
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold uppercase text-muted-foreground flex-shrink-0">{st.label}</span>
        </div>
      );
    });

  return (
    <LiveShell>
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Compliance Checklist</h1>
          <TenderSubtitle client={ws.tender.client} title={ws.tender.title} />
        </div>
        {c && (
          <Button variant="outline" size="sm" onClick={() => step.run()} disabled={step.status === "loading"}>
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            Re-check
          </Button>
        )}
      </div>

      {step.status === "loading" && <LoadingCard title="Checking documents and eligibility…" detail="Comparing the tender's requirements with your profile. Usually 10–30 seconds." />}
      {step.status === "error" && step.error && <ErrorCard message={step.error} onRetry={() => step.run()} />}

      {c && (
        <>
          <div className="section-card">
            <div className={`flex items-start gap-3 px-4 py-3 border rounded-lg ${riskStyle[c.risk_level]}`}>
              <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold">Risk Level: {c.risk_level.toUpperCase()}</p>
                <p className="text-sm text-foreground">{c.risk_reason}</p>
              </div>
            </div>
          </div>

          <div className="section-card">
            <h2 className="font-semibold mb-4">Document Verification</h2>
            <div className="space-y-3">{docs.length ? renderItems(docs) : <p className="text-sm text-muted-foreground">No required documents listed in the tender.</p>}</div>
          </div>

          <div className="section-card">
            <h2 className="font-semibold mb-4">Eligibility Criteria</h2>
            <div className="space-y-3">{elig.length ? renderItems(elig) : <p className="text-sm text-muted-foreground">No eligibility criteria listed in the tender.</p>}</div>
          </div>

          {c.disqualification_flags.length > 0 && (
            <div className="section-card">
              <h2 className="font-semibold mb-4 flex items-center gap-2">
                <Ban className="w-4 h-4 text-destructive" />
                Disqualification clauses
              </h2>
              <div className="space-y-3">
                {c.disqualification_flags.map((d, i) => (
                  <div
                    key={i}
                    className={`p-4 rounded-lg border ${d.applies === "yes" ? "bg-destructive/5 border-destructive/30" : d.applies === "unclear" ? "bg-warning/5 border-warning/20" : "bg-muted/30 border-border"}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-medium">{d.clause}</p>
                      <span className="text-xs font-semibold uppercase flex-shrink-0">
                        {d.applies === "yes" ? "Applies" : d.applies === "unclear" ? "Check" : "Not applicable"}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{d.note}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <div className="flex flex-wrap gap-3">
        <Button variant="cta" onClick={() => navigate("/proposal")}>
          <FileText className="w-4 h-4 mr-2" />
          Generate Final Proposal
        </Button>
        <Button variant="outline" onClick={() => navigate("/company-profile")}>Update company documents</Button>
      </div>
    </LiveShell>
  );
};

export default LiveCompliance;
