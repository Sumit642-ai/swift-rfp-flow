import { useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { DollarSign, History, Shield, ShieldCheck, TrendingUp, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  computeFinalBid, estimatedCost, formatINR, updateWorkspace, useCurrentWorkspace, useLive, type PricingState,
} from "../store";
import { EmptyState, LiveShell, NoTender, TenderSubtitle } from "../ui";

const num = (v: string) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

const LivePricing = () => {
  const navigate = useNavigate();
  const ws = useCurrentWorkspace();
  const catalog = useLive((s) => s.profile?.catalog ?? []);

  const pricedRows = useMemo(
    () => (ws?.specMatch?.rows ?? []).map((r, i) => ({ r, i, sku: catalog.find((s) => s.sku === r.matched_sku) })).filter((x) => x.sku),
    [ws?.specMatch, catalog],
  );

  // Initialise pricing from matched SKUs the first time.
  useEffect(() => {
    if (!ws?.specMatch || ws.pricing) return;
    const lines: PricingState["lines"] = {};
    pricedRows.forEach(({ r, i, sku }) => {
      lines[i] = { qty: r.quantity ?? 1, unit_cost: sku!.unit_cost };
    });
    updateWorkspace(ws.tender.id, (w) => ({
      ...w,
      pricing: { lines, extra_costs: 0, margin_pct: 12, risk_buffer_pct: 3, known_l1: null },
    }));
  }, [ws, pricedRows]);

  if (!ws?.analysis) return <LiveShell><NoTender /></LiveShell>;

  const header = (
    <div>
      <h1 className="text-2xl font-semibold">Pricing & Bid Strategy</h1>
      <TenderSubtitle client={ws.tender.client} title={ws.tender.title} />
    </div>
  );

  if (!ws.specMatch) {
    return (
      <LiveShell>
        {header}
        <EmptyState
          icon={Wrench}
          title="Run spec-match first"
          body="Pricing is built from the SKUs matched to this tender's requirements."
          action={<Button variant="cta" onClick={() => navigate("/spec-match")}>Open Spec-Match</Button>}
        />
      </LiveShell>
    );
  }

  const p = ws.pricing;
  if (!p) return <LiveShell>{header}</LiveShell>;

  const set = (fn: (p: PricingState) => PricingState) => updateWorkspace(ws.tender.id, (w) => (w.pricing ? { ...w, pricing: fn(w.pricing) } : w));
  const cost = estimatedCost(p);
  const finalBid = computeFinalBid(cost, p.margin_pct, p.risk_buffer_pct);
  const unpriced = ws.specMatch.rows.length - pricedRows.length;
  const vsL1 = p.known_l1 ? ((finalBid - p.known_l1) / p.known_l1) * 100 : null;

  return (
    <LiveShell>
      {header}

      <div className="section-card">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h2 className="font-semibold">Pricing Analysis</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-muted/50 border border-border rounded-lg p-5">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <DollarSign className="w-4 h-4" />
              <span className="text-sm font-medium">Estimated Cost</span>
            </div>
            <p className="text-3xl font-bold">{formatINR(cost)}</p>
          </div>
          <div className="bg-muted/50 border border-border rounded-lg p-5">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <TrendingUp className="w-4 h-4" />
              <span className="text-sm font-medium">Margin + Risk Buffer</span>
            </div>
            <p className="text-3xl font-bold">{p.margin_pct + p.risk_buffer_pct}%</p>
          </div>
          <div className="bg-primary/10 border border-primary/20 rounded-lg p-5">
            <div className="flex items-center gap-2 text-primary mb-2">
              <Shield className="w-4 h-4" />
              <span className="text-sm font-medium">Final Bid Price</span>
            </div>
            <p className="text-3xl font-bold text-primary">{formatINR(finalBid)}</p>
          </div>
        </div>
        <p className="text-sm text-muted-foreground mt-4">
          Final bid = Estimated cost × (1 + margin {p.margin_pct}% + risk buffer {p.risk_buffer_pct}%) = {formatINR(cost)} × {(1 + (p.margin_pct + p.risk_buffer_pct) / 100).toFixed(3)}
        </p>

        <div className="grid sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-border">
          <div className="space-y-2">
            <Label htmlFor="pr-margin">Margin %</Label>
            <Input id="pr-margin" type="number" min={0} step={0.5} value={p.margin_pct} onChange={(e) => set((x) => ({ ...x, margin_pct: num(e.target.value) }))} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pr-buffer">Risk buffer %</Label>
            <Input id="pr-buffer" type="number" min={0} step={0.5} value={p.risk_buffer_pct} onChange={(e) => set((x) => ({ ...x, risk_buffer_pct: num(e.target.value) }))} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pr-extra">Other costs (freight, testing, installation) ₹</Label>
            <Input id="pr-extra" type="number" min={0} value={p.extra_costs} onChange={(e) => set((x) => ({ ...x, extra_costs: num(e.target.value) }))} />
          </div>
        </div>
      </div>

      <div className="section-card p-0 overflow-hidden">
        <div className="p-4 border-b border-border bg-muted/30 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-medium">Cost build-up (editable)</h2>
          {unpriced > 0 && <span className="text-xs text-warning">{unpriced} requirement(s) have no matched SKU and are not priced</span>}
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Requirement</th>
                <th>SKU</th>
                <th className="w-32">Quantity</th>
                <th className="w-40">Unit cost ₹</th>
                <th className="text-right">Line total</th>
              </tr>
            </thead>
            <tbody>
              {pricedRows.map(({ r, i, sku }) => {
                const line = p.lines[i] ?? { qty: 0, unit_cost: sku!.unit_cost };
                return (
                  <tr key={i} className="align-top">
                    <td className="max-w-xs text-sm">{r.requirement}</td>
                    <td className="font-mono text-xs">{sku!.sku}{r.status === "partial" && <span className="block text-warning font-sans">partial match</span>}</td>
                    <td>
                      <Input type="number" min={0} value={line.qty} aria-label="Quantity" onChange={(e) => set((x) => ({ ...x, lines: { ...x.lines, [i]: { ...line, qty: num(e.target.value) } } }))} />
                      {r.unit && <span className="text-xs text-muted-foreground">{r.unit}</span>}
                    </td>
                    <td>
                      <Input type="number" min={0} value={line.unit_cost} aria-label="Unit cost" onChange={(e) => set((x) => ({ ...x, lines: { ...x.lines, [i]: { ...line, unit_cost: num(e.target.value) } } }))} />
                    </td>
                    <td className="text-right font-mono">{formatINR(line.qty * line.unit_cost)}</td>
                  </tr>
                );
              })}
              {pricedRows.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center text-muted-foreground text-sm py-6">No requirements matched a SKU. Add costs above or update your catalog.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="section-card border-dashed">
          <div className="flex items-center gap-2 mb-2">
            <History className="w-4 h-4 text-muted-foreground" />
            <h2 className="font-semibold">L1 prediction</h2>
          </div>
          <p className="text-sm text-muted-foreground">Needs historical award data - coming next.</p>
        </div>

        <div className="section-card space-y-3">
          <Label htmlFor="pr-l1" className="font-semibold">Known past L1 for similar tenders (optional) ₹</Label>
          <Input
            id="pr-l1"
            type="number"
            min={0}
            placeholder="e.g. 1250000"
            value={p.known_l1 ?? ""}
            onChange={(e) => set((x) => ({ ...x, known_l1: e.target.value === "" ? null : num(e.target.value) || null }))}
          />
          {vsL1 !== null && p.known_l1 && (
            <p className={`text-sm font-medium ${vsL1 <= 0 ? "text-success" : "text-warning"}`}>
              Our bid {formatINR(finalBid)} is {Math.abs(vsL1).toFixed(1)}% {vsL1 <= 0 ? "below" : "above"} the known L1 of {formatINR(p.known_l1)}.
              {vsL1 > 0 && ` Matching it needs a combined margin + buffer of about ${Math.max(0, (p.known_l1 / (cost || 1) - 1) * 100).toFixed(1)}%.`}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button
          variant="cta"
          onClick={() => {
            set((p) => ({ ...p, confirmed: true }));
            navigate("/compliance");
          }}
        >
          <ShieldCheck className="w-4 h-4 mr-2" />
          Continue to compliance
        </Button>
      </div>
    </LiveShell>
  );
};

export default LivePricing;
