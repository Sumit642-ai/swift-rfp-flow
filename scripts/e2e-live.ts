/**
 * End-to-end check of the Live mode API flow with a real tender and the sample SKU catalog.
 *
 *   node scripts/e2e-live.ts                       # against the local dev server (npm run dev)
 *   node scripts/e2e-live.ts https://<preview>.vercel.app
 *   node scripts/e2e-live.ts <url> --upload path/to/tender.pdf   # also test the PDF upload path
 *
 * Steps: health → scan → relevance → analyze → spec-match → compliance → proposal.
 * Needs Node 22.18+ (runs TypeScript directly). Exits non-zero on the first failure.
 */
import { readFileSync } from "node:fs";
import { parseCatalogCsv } from "../src/live/csv.ts";

const base = (process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "http://localhost:5173").replace(/\/$/, "");
const uploadIdx = process.argv.indexOf("--upload");
const uploadPath = uploadIdx > 0 ? process.argv[uploadIdx + 1] : null;
const PREFERRED_TENDER = "SA202600165401"; // ISRO SAC "Space qualified DC wires"; falls back to the first live tender

const catalog = parseCatalogCsv(readFileSync(new URL("../public/sample-sku-catalog.csv", import.meta.url), "utf8")).skus;
const profile = {
  company_name: "Shakti Power Systems Pvt Ltd",
  sectors: ["Electrical equipment", "Wires & cables", "Power distribution", "Aerospace interconnect"],
  keywords: ["PTFE wire", "hook-up wire", "twisted pair", "coaxial cable", "transformer", "switchgear", "LED lighting"],
  locations: ["Gujarat", "Maharashtra", "Karnataka", "Pan-India"],
  turnover_band: "₹5–25 Cr",
  is_mse: true,
  docs: { gst: true, pan: true, emd: true, bank_guarantee: true, iso: true, mse_udyam: true, past_experience: false },
};

let failed = false;
async function step<T>(name: string, fn: () => Promise<T>): Promise<T> {
  const t0 = Date.now();
  process.stdout.write(`• ${name} … `);
  try {
    const out = await fn();
    console.log(`ok (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
    return out;
  } catch (err) {
    console.log(`FAILED (${((Date.now() - t0) / 1000).toFixed(1)}s)\n    ${(err as Error).message}`);
    failed = true;
    throw err;
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(base + path, { ...init, signal: AbortSignal.timeout(300_000) });
  const text = await res.text();
  let body: any;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Error(`HTTP ${res.status}, non-JSON response: ${text.slice(0, 200)}`);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status} ${body?.error?.code}: ${body?.error?.message}`);
  return body as T;
}
const post = <T>(path: string, body: unknown) => call<T>(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

async function main() {
  console.log(`Rifto Live e2e against ${base} · ${catalog.length} SKUs in sample catalog\n`);

  const health = await step("health", () => call<{ model: string; llm_configured: boolean }>("/api/health"));
  console.log(`    model=${health.model} llm_configured=${health.llm_configured}`);

  const { tenders } = await step("scan ISRO portal", () => call<{ tenders: any[] }>("/api/scan?limit=20"));
  const tender = tenders.find((t) => t.id === PREFERRED_TENDER) ?? tenders[0];
  if (!tender) throw new Error("No tenders returned by scan");
  console.log(`    ${tenders.length} tenders; using ${tender.id} "${tender.title}" (closes ${tender.deadline})`);

  const rel = await step("relevance (LLM)", () => post<any>("/api/relevance", { tender, profile }));
  console.log(`    score=${rel.relevance_score} ${rel.bid_or_skip} · ${rel.reasons[0]}`);

  const an = await step("analyze scraped tender PDF (pdf-parse + LLM)", () => post<any>("/api/analyze", { source: "isro", tender_id: tender.id }));
  if (an.status !== "ok") throw new Error(`analysis status ${an.status}: ${an.message}`);
  const a = an.analysis;
  console.log(`    ${an.pages} pages, ${an.chars} chars · ${a.technical_specs.length} specs, ${a.required_documents.length} docs, ${a.eligibility_criteria.length} eligibility, deadline=${a.deadline}, EMD=${a.emd_amount}`);

  if (uploadPath) {
    const file = new Blob([readFileSync(uploadPath)], { type: "application/pdf" });
    const form = new FormData();
    form.append("file", file, uploadPath.split(/[\\/]/).pop());
    const up = await step("analyze uploaded PDF", () => call<any>("/api/analyze", { method: "POST", body: form }));
    console.log(`    status=${up.status} id=${up.tenderId}`);
  }

  const sm = await step("spec-match (LLM)", () =>
    post<any>("/api/spec-match", { tenderId: an.tenderId, technical_specs: a.technical_specs, quantities: a.quantities, catalog }),
  );
  for (const r of sm.rows) console.log(`    [${r.status.padEnd(7)}] ${String(r.match_percent).padStart(3)}% ${r.matched_sku ?? "-"} ← ${r.requirement.slice(0, 70)}`);

  const comp = await step("compliance (LLM)", () =>
    post<any>("/api/compliance", {
      tenderId: an.tenderId,
      required_documents: a.required_documents,
      eligibility_criteria: a.eligibility_criteria,
      disqualification_clauses: a.disqualification_clauses,
      profile,
    }),
  );
  console.log(`    risk=${comp.risk_level}: ${comp.risk_reason}`);

  const prop = await step("proposal draft (LLM)", () => post<any>("/api/proposal", { tenderId: an.tenderId, analysis: a, spec_match: sm, profile }));
  const mentionsRifto = /rifto/i.test(JSON.stringify(prop));
  console.log(`    exec summary ${prop.executive_summary.length} chars · mentions Rifto: ${mentionsRifto ? "YES (bad)" : "no"}`);
  if (mentionsRifto) throw new Error("Proposal mentions Rifto; the bidder must be the customer company");

  console.log("\nAll Live steps passed.");
}

main().catch(() => {
  if (!failed) console.error("Unexpected failure");
  process.exit(1);
});
