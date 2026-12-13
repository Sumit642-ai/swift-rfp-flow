import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BarChart3, ChevronDown, ChevronRight, Download, RefreshCw, ThumbsDown, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import type { ProposalDraft } from "../../../shared/schemas";
import { apiPost } from "../api";
import {
  computeFinalBid, estimatedCost, formatINR, isProfileReady, profileSummary, update, updateWorkspace, useCurrentWorkspace, useLive,
  type Outcome, type Workspace,
} from "../store";
import { downloadLiveProposalPdf } from "../proposalPdf";
import { ErrorCard, LiveShell, LoadingCard, NeedsProfile, NoTender, TenderSubtitle, useAsyncStep } from "../ui";

type SectionId = "executive" | "technical" | "pricing" | "compliance";
const SECTIONS: { id: SectionId; label: string; field?: keyof ProposalDraft }[] = [
  { id: "executive", label: "Executive Summary", field: "executive_summary" },
  { id: "technical", label: "Technical Response", field: "technical_response" },
  { id: "pricing", label: "Pricing Sheet" },
  { id: "compliance", label: "Compliance Annexure", field: "compliance_annex" },
];

function finalBidOf(ws: Workspace): number | null {
  if (!ws.pricing) return null;
  return computeFinalBid(estimatedCost(ws.pricing), ws.pricing.margin_pct, ws.pricing.risk_buffer_pct);
}

/** Pricing sheet is computed from the Pricing screen, never written by the AI. */
function pricingSheetText(ws: Workspace, catalog: { sku: string; name: string }[]): string {
  if (!ws.pricing || !ws.specMatch) return "Pricing not prepared yet. Complete the Pricing step.";
  const lines = Object.entries(ws.pricing.lines).map(([i, l]) => {
    const row = ws.specMatch!.rows[Number(i)];
    const sku = catalog.find((s) => s.sku === row?.matched_sku);
    return `- ${sku ? `${sku.sku} ${sku.name}` : row?.requirement}: ${l.qty} x ${formatINR(l.unit_cost)} = ${formatINR(l.qty * l.unit_cost)}`;
  });
  const p = ws.pricing;
  return [
    ...lines,
    p.extra_costs ? `- Other costs (freight, testing, installation): ${formatINR(p.extra_costs)}` : "",
    "",
    `Total bid price (excl. taxes as applicable): ${formatINR(finalBidOf(ws) ?? 0)}`,
  ]
    .filter((x, i, arr) => x !== "" || arr[i - 1] !== "")
    .join("\n");
}

const LiveProposal = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const ws = useCurrentWorkspace();
  const profile = useLive((s) => s.profile);
  const outcomes = useLive((s) => s.outcomes);
  const [section, setSection] = useState<SectionId>("executive");
  const [confirmRegen, setConfirmRegen] = useState(false);
  const autoRan = useRef(false);

  const step = useAsyncStep(
    useCallback(
      async (refresh: boolean = false) => {
        if (!ws?.analysis || !isProfileReady(profile)) return;
        const res = await apiPost<ProposalDraft>("/api/proposal", {
          tenderId: ws.tender.id,
          analysis: ws.analysis,
          spec_match: ws.specMatch ? { rows: ws.specMatch.rows, notes: ws.specMatch.notes } : null,
          profile: profileSummary(profile),
          refresh,
        });
        updateWorkspace(ws.tender.id, (w) => ({ ...w, proposal: { ...res, generatedAt: new Date().toISOString() } }));
        update((s) => (s.proposalsDrafted.includes(ws.tender.id) ? s : { ...s, proposalsDrafted: [...s.proposalsDrafted, ws.tender.id] }));
      },
      [ws, profile],
    ),
  );

  const ready = !!ws?.analysis && isProfileReady(profile);
  useEffect(() => {
    if (ready && !ws?.proposal && !autoRan.current) {
      autoRan.current = true;
      step.run(false);
    }
  }, [ready, ws?.proposal, step]);

  if (!ws?.analysis) return <LiveShell><NoTender /></LiveShell>;
  if (!isProfileReady(profile)) return <LiveShell><NeedsProfile what="drafting the proposal" /></LiveShell>;

  const proposal = ws.proposal;
  const current = SECTIONS.find((s) => s.id === section)!;
  const catalog = profile.catalog;
  const finalBid = finalBidOf(ws);
  const myOutcome = outcomes.find((o) => o.tenderId === ws.tender.id);

  const edit = (field: keyof ProposalDraft, value: string) =>
    updateWorkspace(ws.tender.id, (w) => (w.proposal ? { ...w, proposal: { ...w.proposal, [field]: value } } : w));

  const recordOutcome = (outcome: Outcome["outcome"]) => {
    const entry: Outcome = {
      tenderId: ws.tender.id,
      title: ws.tender.title,
      client: ws.tender.client,
      outcome,
      final_price: finalBid,
      date: new Date().toISOString(),
    };
    update((s) => ({ ...s, outcomes: [entry, ...s.outcomes.filter((o) => o.tenderId !== ws.tender.id)] }));
    toast({ title: `Marked as ${outcome}`, description: finalBid ? `Final price ${formatINR(finalBid)} saved` : "Saved (no price set)" });
  };

  const download = () => {
    if (!proposal) return;
    downloadLiveProposalPdf({
      bidderName: profile.company_name,
      clientName: ws.analysis!.issuing_authority ?? ws.tender.client,
      tenderTitle: ws.analysis!.title || ws.tender.title,
      tenderRef: ws.analysis!.tender_reference ?? ws.tender.id,
      sections: [
        { heading: "Executive Summary", body: proposal.executive_summary },
        { heading: "Technical Response", body: proposal.technical_response },
        { heading: "Pricing Sheet", body: pricingSheetText(ws, catalog) },
        { heading: "Compliance Annexure", body: proposal.compliance_annex },
      ],
    });
  };

  return (
    <LiveShell>
      <div>
        <h1 className="text-2xl font-semibold">Final Proposal Draft</h1>
        <TenderSubtitle client={ws.tender.client} title={ws.tender.title} />
        <p className="text-xs text-muted-foreground mt-1">Bidder: {profile.company_name}</p>
      </div>

      {step.status === "loading" && <LoadingCard title="Drafting proposal…" detail="Writing the executive summary, technical response and compliance annexure from the extracted data. Usually 30–60 seconds." />}
      {step.status === "error" && step.error && <ErrorCard message={step.error} onRetry={() => step.run(false)} />}
      {!ws.specMatch && <div className="rounded-md border border-warning/30 bg-warning/5 p-3 text-sm">Spec-match hasn't been run, so the technical response won't reference your SKUs.</div>}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="section-card h-fit">
          <h2 className="font-semibold mb-4">Proposal Sections</h2>
          <div className="space-y-1">
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                onClick={() => setSection(s.id)}
                className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-md text-left text-sm transition-colors ${
                  section === s.id ? "bg-primary/10 text-primary font-medium" : "hover:bg-muted text-muted-foreground"
                }`}
              >
                {section === s.id ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 section-card">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="font-semibold">{current.label}</h2>
            {current.field && proposal && <span className="text-xs text-muted-foreground">Editable · saved automatically</span>}
          </div>

          {current.field ? (
            proposal ? (
              <Textarea
                value={proposal[current.field]}
                onChange={(e) => edit(current.field!, e.target.value)}
                className="min-h-[320px] font-sans leading-relaxed"
                aria-label={current.label}
              />
            ) : (
              <div className="bg-muted/30 border border-border rounded-lg p-6 min-h-[200px] text-muted-foreground italic">
                {step.status === "loading" ? "Drafting…" : "No draft yet."}
              </div>
            )
          ) : (
            <pre className="bg-muted/30 border border-border rounded-lg p-6 min-h-[200px] text-sm whitespace-pre-wrap font-sans">{pricingSheetText(ws, catalog)}</pre>
          )}

          <div className="flex flex-wrap gap-3 mt-6 pt-6 border-t border-border">
            <Button variant="cta" onClick={download} disabled={!proposal}>
              <Download className="w-4 h-4 mr-2" />
              Download as PDF
            </Button>
            <Button
              variant="outline"
              disabled={step.status === "loading"}
              onClick={() => {
                if (proposal && !confirmRegen) return setConfirmRegen(true);
                setConfirmRegen(false);
                step.run(true);
              }}
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              {confirmRegen ? "Replace my edits? Click to confirm" : proposal ? "Regenerate draft" : "Draft with AI"}
            </Button>
          </div>
        </div>
      </div>

      <div className="section-card">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="font-medium">Submit feedback</h3>
            <p className="text-sm text-muted-foreground">
              Record the outcome after submission{finalBid ? ` · final price ${formatINR(finalBid)}` : " · set a price on the Pricing screen first"}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant={myOutcome?.outcome === "won" ? "success" : "outline"} size="sm" onClick={() => recordOutcome("won")}>
              <ThumbsUp className="w-4 h-4 mr-1.5" />
              Won
            </Button>
            <Button variant={myOutcome?.outcome === "lost" ? "destructive" : "outline"} size="sm" onClick={() => recordOutcome("lost")}>
              <ThumbsDown className="w-4 h-4 mr-1.5" />
              Lost
            </Button>
          </div>
        </div>

        {outcomes.length > 0 && (
          <div className="mt-6 pt-6 border-t border-border overflow-x-auto">
            <h4 className="text-sm font-medium mb-2">Bid history</h4>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Tender</th>
                  <th>Outcome</th>
                  <th className="text-right">Final price</th>
                </tr>
              </thead>
              <tbody>
                {outcomes.map((o) => (
                  <tr key={o.tenderId}>
                    <td className="whitespace-nowrap">{new Date(o.date).toLocaleDateString("en-IN")}</td>
                    <td>
                      <div className="text-sm">{o.title}</div>
                      <div className="text-xs text-muted-foreground font-mono">{o.tenderId}</div>
                    </td>
                    <td>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${o.outcome === "won" ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}>
                        {o.outcome === "won" ? "Won" : "Lost"}
                      </span>
                    </td>
                    <td className="text-right font-mono">{o.final_price !== null ? formatINR(o.final_price) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="flex justify-center">
        <Button variant="outline" onClick={() => navigate("/analytics")}>
          <BarChart3 className="w-4 h-4 mr-2" />
          View Analytics & ROI
        </Button>
      </div>
    </LiveShell>
  );
};

export default LiveProposal;
