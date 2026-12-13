import type { ComponentType, ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle, Ban, ClipboardList, DollarSign, FileText, FileWarning, Hash, ListChecks, MapPin, Package, ScanLine, ShieldCheck, Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCurrentWorkspace } from "../store";
import { EmptyState, LiveShell, NoTender } from "../ui";

function Field({ icon: Icon, label, children, tone = "muted" }: { icon: ComponentType<{ className?: string }>; label: string; children: ReactNode; tone?: "muted" | "warning" | "danger" }) {
  const bg = tone === "warning" ? "bg-warning/10" : tone === "danger" ? "bg-destructive/10" : "bg-muted";
  const fg = tone === "warning" ? "text-warning" : tone === "danger" ? "text-destructive" : "text-muted-foreground";
  return (
    <div className="flex gap-3">
      <div className={`w-8 h-8 rounded-lg ${bg} flex items-center justify-center flex-shrink-0`}>
        <Icon className={`w-4 h-4 ${fg}`} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-muted-foreground mb-1">{label}</p>
        <div className="text-foreground">{children}</div>
      </div>
    </div>
  );
}

function List({ items, empty = "Not stated in the document" }: { items: string[]; empty?: string }) {
  if (!items.length) return <p className="text-muted-foreground text-sm italic">{empty}</p>;
  return (
    <ul className="list-disc list-inside space-y-1 text-sm">
      {items.map((x, i) => (
        <li key={i}>{x}</li>
      ))}
    </ul>
  );
}

const ns = (v: string | null) => v ?? <span className="text-muted-foreground italic text-sm">Not stated</span>;

const LiveSummary = () => {
  const navigate = useNavigate();
  const ws = useCurrentWorkspace();

  if (!ws) return <LiveShell><NoTender /></LiveShell>;

  if (ws.scanned || !ws.analysis) {
    return (
      <LiveShell>
        <EmptyState
          icon={ScanLine}
          title="Scanned document: OCR coming soon"
          body={`"${ws.tender.title}" (${ws.pages} pages) has no text layer, so it can't be read yet. Try a text-based PDF of the tender.`}
          action={<Button variant="cta" onClick={() => navigate("/rfp-discovery")}>Back to Discovery</Button>}
        />
      </LiveShell>
    );
  }

  const a = ws.analysis;

  return (
    <LiveShell>
      <div className="section-card">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
              <FileText className="w-4 h-4" />
              {a.tender_reference ?? ws.tender.id}
            </div>
            <h1 className="text-2xl font-semibold">{a.title || ws.tender.title}</h1>
            <p className="text-muted-foreground mt-1">{a.issuing_authority ?? ws.tender.client}</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-medium bg-muted text-muted-foreground">
              {ws.tender.source === "isro" ? "ISRO e-procurement" : "Uploaded PDF"} · {ws.pages} pages
            </span>
            <div className="text-sm text-muted-foreground text-right">
              <span className="font-medium text-foreground">{a.estimated_value ?? "Value not stated"}</span>
              <span className="mx-2">•</span>
              <span>Due: {a.deadline ?? ws.tender.deadline ?? "not stated"}</span>
            </div>
          </div>
        </div>
      </div>

      {ws.truncated && (
        <div className="rounded-md border border-warning/30 bg-warning/5 p-3 text-sm">
          This document is very long; only the first ~100k tokens were analysed. Check the later annexures manually.
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 section-card">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="font-semibold">AI Summary</h2>
            <span className="text-xs text-muted-foreground">Extracted by Claude · {new Date(ws.analyzedAt).toLocaleString("en-IN")}</span>
          </div>

          <div className="space-y-5">
            <Field icon={Package} label="Summary">
              <p>{a.summary}</p>
            </Field>
            <Field icon={ClipboardList} label="Scope of work">
              <List items={a.scope_items} />
            </Field>
            <Field icon={Wrench} label="Technical specifications">
              <List items={a.technical_specs} />
            </Field>
            <Field icon={Hash} label="Quantities">
              {a.quantities.length ? (
                <table className="data-table text-sm">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Quantity (as written)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.quantities.map((q, i) => (
                      <tr key={i}>
                        <td>{q.item}</td>
                        <td className="font-mono text-xs">{q.as_written}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="text-muted-foreground text-sm italic">Not stated in the document</p>
              )}
            </Field>
            <div className="grid sm:grid-cols-2 gap-5">
              <Field icon={MapPin} label="Delivery location">{ns(a.delivery_location)}</Field>
              <Field icon={DollarSign} label="EMD amount">{ns(a.emd_amount)}</Field>
            </div>
            <Field icon={ListChecks} label="Required documents">
              <List items={a.required_documents} />
            </Field>
            <Field icon={FileWarning} label="Eligibility criteria" tone="warning">
              <List items={a.eligibility_criteria} />
            </Field>
            <Field icon={Ban} label="Disqualification clauses" tone="danger">
              <List items={a.disqualification_clauses} empty="None found" />
            </Field>
          </div>
        </div>

        <div className="section-card h-fit">
          <h2 className="font-semibold mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <Button variant="cta" className="w-full justify-start" onClick={() => navigate("/spec-match")}>
              <Wrench className="w-4 h-4 mr-2" />
              Spec-Match
            </Button>
            <Button variant="outline" className="w-full justify-start" onClick={() => navigate("/pricing")}>
              <DollarSign className="w-4 h-4 mr-2" />
              Pricing
            </Button>
            <Button variant="outline" className="w-full justify-start" onClick={() => navigate("/compliance")}>
              <ShieldCheck className="w-4 h-4 mr-2" />
              Compliance
            </Button>
          </div>
          {a.disqualification_clauses.length > 0 && (
            <div className="mt-6 p-3 rounded-md bg-destructive/5 border border-destructive/20 text-sm flex gap-2">
              <AlertTriangle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
              {a.disqualification_clauses.length} disqualification clause(s) found. Review them in Compliance.
            </div>
          )}
        </div>
      </div>
    </LiveShell>
  );
};

export default LiveSummary;
