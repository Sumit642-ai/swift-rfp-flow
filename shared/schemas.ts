/**
 * Shared data contracts for Live mode.
 * Used by the API routes (runtime validation) and the UI (types only: `import type`).
 *
 * LLM output schemas avoid numeric min/max and optional fields on purpose:
 * structured outputs need every field required (use null for "not stated"),
 * and ranges are clamped in code after validation.
 */
import { z } from "zod/v4";

// ---------------------------------------------------------------------------
// Company profile (stored in the browser, sent with each request)
// ---------------------------------------------------------------------------

export const COMPANY_DOCS = [
  { key: "gst", label: "GST registration" },
  { key: "pan", label: "PAN" },
  { key: "emd", label: "EMD capability" },
  { key: "bank_guarantee", label: "Bank guarantee" },
  { key: "iso", label: "ISO certification" },
  { key: "mse_udyam", label: "MSE / Udyam certificate" },
  { key: "past_experience", label: "Past experience certificates" },
] as const;

export type CompanyDocKey = (typeof COMPANY_DOCS)[number]["key"];

export const TURNOVER_BANDS = [
  "Below ₹1 Cr",
  "₹1–5 Cr",
  "₹5–25 Cr",
  "₹25–100 Cr",
  "Above ₹100 Cr",
] as const;

export const SkuSchema = z.object({
  sku: z.string(),
  name: z.string(),
  specs: z.string(),
  unit_cost: z.number(),
});
export type Sku = z.infer<typeof SkuSchema>;

export const CompanyProfileSchema = z.object({
  company_name: z.string(),
  sectors: z.array(z.string()),
  keywords: z.array(z.string()),
  locations: z.array(z.string()),
  turnover_band: z.string(),
  is_mse: z.boolean(),
  docs: z.record(z.string(), z.boolean()),
  catalog: z.array(SkuSchema),
  catalog_filename: z.string().nullable(),
});
export type CompanyProfile = z.infer<typeof CompanyProfileSchema>;

/** Profile without the catalog, for steps that don't need SKUs. */
export const ProfileSummarySchema = CompanyProfileSchema.omit({ catalog: true, catalog_filename: true });
export type ProfileSummary = z.infer<typeof ProfileSummarySchema>;

// ---------------------------------------------------------------------------
// Discovery
// ---------------------------------------------------------------------------

export const ScrapedTenderSchema = z.object({
  id: z.string(),
  source: z.literal("isro"),
  client: z.string(),
  title: z.string(),
  /** ISO date YYYY-MM-DD, or null when the portal date could not be parsed. */
  deadline: z.string().nullable(),
  deadline_raw: z.string(),
  doc_url: z.string(),
});
export type ScrapedTender = z.infer<typeof ScrapedTenderSchema>;

export const RelevanceSchema = z.object({
  relevance_score: z.number().describe("0.0 to 1.0"),
  matched_keywords: z.array(z.string()),
  reasons: z.array(z.string()).describe("2-4 short reasons"),
  bid_or_skip: z.enum(["bid", "skip"]),
});
export type Relevance = z.infer<typeof RelevanceSchema>;

// ---------------------------------------------------------------------------
// Tender analysis
// ---------------------------------------------------------------------------

export const QuantitySchema = z.object({
  item: z.string(),
  quantity: z.number().nullable(),
  unit: z.string().nullable(),
  as_written: z.string().describe("Quantity exactly as written in the tender, e.g. '7500 - 9999 m'"),
});

export const TenderAnalysisSchema = z.object({
  title: z.string(),
  issuing_authority: z.string().nullable(),
  tender_reference: z.string().nullable(),
  summary: z.string(),
  scope_items: z.array(z.string()),
  technical_specs: z.array(z.string()),
  quantities: z.array(QuantitySchema),
  delivery_location: z.string().nullable(),
  deadline: z.string().nullable().describe("Bid submission due date as YYYY-MM-DD, or null"),
  emd_amount: z.string().nullable(),
  estimated_value: z.string().nullable(),
  required_documents: z.array(z.string()),
  eligibility_criteria: z.array(z.string()),
  disqualification_clauses: z.array(z.string()),
});
export type TenderAnalysis = z.infer<typeof TenderAnalysisSchema>;

export type AnalyzeResponse =
  | { status: "ok"; tenderId: string; pages: number; chars: number; truncated: boolean; analysis: TenderAnalysis }
  | { status: "scanned"; tenderId: string; pages: number; message: string };

// ---------------------------------------------------------------------------
// Spec-match
// ---------------------------------------------------------------------------

export const SpecMatchRowSchema = z.object({
  requirement: z.string(),
  matched_sku: z.string().nullable(),
  match_percent: z.number().describe("0 to 100"),
  status: z.enum(["matched", "partial", "missing"]),
  note: z.string(),
  quantity: z.number().nullable().describe("Quantity required for this line from the tender, or null"),
  unit: z.string().nullable(),
});
export const SpecMatchSchema = z.object({
  rows: z.array(SpecMatchRowSchema),
  notes: z.string().describe("1-3 sentences on the biggest gaps"),
});
export type SpecMatchRow = z.infer<typeof SpecMatchRowSchema>;
export type SpecMatch = z.infer<typeof SpecMatchSchema>;

// ---------------------------------------------------------------------------
// Compliance
// ---------------------------------------------------------------------------

export const ComplianceLlmSchema = z.object({
  items: z.array(
    z.object({
      item: z.string(),
      kind: z.enum(["document", "eligibility"]),
      status: z.enum(["present", "missing", "unclear"]),
      matched_company_doc: z.string().nullable(),
      note: z.string(),
    }),
  ),
  disqualification_flags: z.array(
    z.object({
      clause: z.string(),
      applies: z.enum(["yes", "no", "unclear"]),
      note: z.string(),
    }),
  ),
});
export type ComplianceLlm = z.infer<typeof ComplianceLlmSchema>;

export type RiskLevel = "low" | "medium" | "high";
export type ComplianceResult = ComplianceLlm & { risk_level: RiskLevel; risk_reason: string };

/** Deterministic risk rule, so the level is explainable and not an LLM guess. */
export function computeRisk(c: ComplianceLlm): { risk_level: RiskLevel; risk_reason: string } {
  const missingDocs = c.items.filter((i) => i.kind === "document" && i.status === "missing");
  const missingElig = c.items.filter((i) => i.kind === "eligibility" && i.status === "missing");
  const unclear = c.items.filter((i) => i.status === "unclear");
  const dqYes = c.disqualification_flags.filter((d) => d.applies === "yes");
  const dqUnclear = c.disqualification_flags.filter((d) => d.applies === "unclear");
  const names = (xs: { item: string }[]) => xs.slice(0, 2).map((x) => x.item).join("; ");

  if (dqYes.length) return { risk_level: "high", risk_reason: `A disqualification clause appears to apply: ${dqYes[0].clause}` };
  if (missingElig.length) return { risk_level: "high", risk_reason: `Eligibility not met: ${names(missingElig)}` };
  if (missingDocs.length >= 3) return { risk_level: "high", risk_reason: `${missingDocs.length} required documents missing (${names(missingDocs)}…)` };
  if (missingDocs.length) return { risk_level: "medium", risk_reason: `${missingDocs.length} required document(s) missing: ${names(missingDocs)}` };
  if (unclear.length || dqUnclear.length) {
    return { risk_level: "medium", risk_reason: `${unclear.length + dqUnclear.length} item(s) need manual confirmation` };
  }
  return { risk_level: "low", risk_reason: "All listed documents and eligibility criteria appear to be covered" };
}

// ---------------------------------------------------------------------------
// Proposal
// ---------------------------------------------------------------------------

export const ProposalSchema = z.object({
  executive_summary: z.string(),
  technical_response: z.string(),
  compliance_annex: z.string(),
});
export type ProposalDraft = z.infer<typeof ProposalSchema>;

// ---------------------------------------------------------------------------
// API errors
// ---------------------------------------------------------------------------

export interface ApiErrorBody {
  error: { code: string; message: string };
}
