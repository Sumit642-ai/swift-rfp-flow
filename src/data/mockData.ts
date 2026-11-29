// ---------------------------------------------------------------------------
// Demo data for the Rifto prototype. All derived numbers (final bid, L1 position,
// ROI, KPI counts) are computed here so every screen reads from one source.
// ---------------------------------------------------------------------------

/** The bidding company (the customer using Rifto) — never Rifto itself. */
export const bidder = {
  name: "Shakti Power Systems Pvt Ltd",
};

/** Fixed "today" for the demo so "Deadlines this week" is stable and matches the data. */
export const DEMO_TODAY = "2026-12-14";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Number of deadlines falling within the 7 days starting at DEMO_TODAY. */
export const countDeadlinesThisWeek = (deadlines: string[], today: string = DEMO_TODAY): number => {
  const start = new Date(today).getTime();
  const end = start + 7 * DAY_MS;
  return deadlines.filter((d) => {
    const t = new Date(d).getTime();
    return t >= start && t < end;
  }).length;
};

// ---- Pricing ---------------------------------------------------------------

export interface PricingInputs {
  estimated_cost_cr: number;
  margin_pct: number;
  risk_buffer_pct: number;
  /** Predicted L1 (lowest valid bid) range from past awards, ₹ Cr. */
  l1_low_cr: number;
  l1_high_cr: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Final bid = Estimated cost × (1 + margin + risk buffer). */
export const computeFinalBid = (
  p: Pick<PricingInputs, "estimated_cost_cr" | "margin_pct" | "risk_buffer_pct">
) => round2(p.estimated_cost_cr * (1 + p.margin_pct / 100 + p.risk_buffer_pct / 100));

export const formatCr = (n: number) => `₹${n.toFixed(2)} Cr`;

export const buildPricing = (p: PricingInputs) => {
  const final_bid_cr = computeFinalBid(p);
  const l1_mid_cr = round2((p.l1_low_cr + p.l1_high_cr) / 2);
  // Margin (excluding risk buffer) at which our bid would equal the bottom of the L1 range.
  const margin_for_l1_low_pct = round2((p.l1_low_cr / p.estimated_cost_cr - 1) * 100 - p.risk_buffer_pct);
  const vsMidPct = round2(((final_bid_cr - l1_mid_cr) / l1_mid_cr) * 100);
  const range = `${formatCr(p.l1_low_cr)}–${formatCr(p.l1_high_cr).replace("₹", "")}`;

  let position: "below" | "within" | "above";
  let recommendation: string;
  if (final_bid_cr < p.l1_low_cr) {
    position = "below";
    recommendation = `Our bid of ${formatCr(final_bid_cr)} is below the predicted L1 range (${range}). We would likely be L1, but margin is thin; consider raising the bid toward ${formatCr(p.l1_low_cr)}.`;
  } else if (final_bid_cr <= p.l1_high_cr) {
    position = "within";
    recommendation = `Our bid of ${formatCr(final_bid_cr)} sits inside the predicted L1 range (${range}), ${Math.abs(vsMidPct).toFixed(1)}% ${vsMidPct >= 0 ? "above" : "below"} the midpoint (${formatCr(l1_mid_cr)}). Competitive, but L1 is not assured. To target the bottom of the range, margin would need to drop to about ${margin_for_l1_low_pct.toFixed(1)}% (keeping the ${p.risk_buffer_pct}% risk buffer).`;
  } else {
    position = "above";
    recommendation = `Our bid of ${formatCr(final_bid_cr)} is above the predicted L1 range (${range}). L1 is unlikely; reduce margin to about ${margin_for_l1_low_pct.toFixed(1)}% to reach the bottom of the range.`;
  }

  return { ...p, final_bid_cr, l1_mid_cr, margin_for_l1_low_pct, position, recommendation, l1_range_label: range };
};

// ---- Demo tender -----------------------------------------------------------

export const rfpData = {
  id: "RFP-2026-001",
  client: "State DISCOM — Distribution Division",
  title: "Supply & Installation of 11kV Distribution Transformers",
  sector: "Power Distribution",
  value_inr_cr: 22,
  deadline: "2026-12-18",
  relevance_score: 0.92,
  summary: {
    scope:
      "Supply, installation and commissioning of 500 nos. 11kV/433V, 100 kVA, 3-phase oil-immersed distribution transformers (IS 1180 Level-2, CRGO core) with ACSR Dog conductor jumpers and terminations.",
    deliverables: [
      "Supply of 500 nos. 11/0.433 kV, 100 kVA transformers",
      "Installation on DP structures with ACSR Dog jumpers",
      "Site testing and commissioning",
    ],
    risks: [
      "Delivery lead time for CRGO core material",
      "Valid CPRI/ERDA type-test report required with bid",
    ],
  },
  requirements: [
    { req: "11kV/433V 100 kVA oil-immersed transformer (IS 1180 Level-2)", match: 0.95, status: "matched", sku: "DT-100-11" },
    { req: "Valid CPRI/ERDA type-test report", match: 0.6, status: "review", note: "Missing certificate" },
    { req: "Site installation & testing", match: 0.8, status: "matched", vendor: "TestCo" },
  ],
  pricing: buildPricing({
    estimated_cost_cr: 18,
    margin_pct: 12,
    risk_buffer_pct: 2,
    l1_low_cr: 19.4,
    l1_high_cr: 20.9,
  }),
  compliance: { EMD: true, GST: true, TypeTestReport: false, BankGuarantee: true },
};

export const rfpList = [
  {
    client: rfpData.client,
    title: rfpData.title,
    sector: rfpData.sector,
    deadline: rfpData.deadline,
    relevance: rfpData.relevance_score,
    relevanceLabel: "High",
  },
  {
    client: "Metro Rail Ltd",
    title: "Station HVAC",
    sector: "Construction",
    deadline: "2027-01-15",
    relevance: 0.65,
    relevanceLabel: "Med",
  },
  {
    client: "Regional Hospital",
    title: "Medical Equipment Supply",
    sector: "Healthcare",
    deadline: "2026-12-16",
    relevance: 0.42,
    relevanceLabel: "Low",
  },
  {
    client: "State Road Development Corp",
    title: "LED Street Lighting Retrofit",
    sector: "Infrastructure",
    deadline: "2027-01-28",
    relevance: 0.58,
    relevanceLabel: "Med",
  },
  {
    client: "Municipal Water Board",
    title: "Pump Set Supply & Installation",
    sector: "Utilities",
    deadline: "2027-02-12",
    relevance: 0.47,
    relevanceLabel: "Low",
  },
];

// ---- Analytics / ROI -------------------------------------------------------

const manualHours = 144;
const riftoHours = 16;

/** Indian digit grouping, e.g. 5700000 -> "₹57,00,000". */
export const formatInr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Annual saving = RFPs/year × (manual hours − Rifto hours) × hourly cost. */
export const computeAnnualSaving = (
  rfpsPerYear: number,
  manualHrs: number,
  riftoHrs: number,
  hourlyCost: number
) => rfpsPerYear * (manualHrs - riftoHrs) * hourlyCost;

export const formatSaving = (n: number) => {
  const lakh = n / 100000;
  return `${formatInr(n)} (₹${Number.isInteger(lakh) ? lakh : lakh.toFixed(1)} Lakh)`;
};

const roiInputs = { avgRfpsYear: 120, teamHoursManual: 28, teamHoursRifto: 9, hourlyBlendedCost: 2500 };
const annualSavingInr = computeAnnualSaving(
  roiInputs.avgRfpsYear,
  roiInputs.teamHoursManual,
  roiInputs.teamHoursRifto,
  roiInputs.hourlyBlendedCost
);

export const analyticsData = {
  responseTime: {
    manual: manualHours,
    rifto: riftoHours,
    manualLabel: "~6 days",
    riftoLabel: "~16 hours",
    reduction: `${Math.round(((manualHours - riftoHours) / manualHours) * 100)}%`,
  },
  timeAllocation: {
    manual: { lowValue: 80, highValue: 20 },
    rifto: { lowValue: 20, highValue: 80 },
  },
  winRate: [
    { month: "Month 0", rate: 22 },
    { month: "Month 3", rate: 30 },
    { month: "Month 6", rate: 34 },
  ],
  roi: {
    ...roiInputs,
    annualSavingInr,
    annualSaving: formatSaving(annualSavingInr),
  },
};

// ---- Login KPIs ------------------------------------------------------------

export const loginKpis = {
  activeRfps: rfpList.length,
  deadlinesThisWeek: countDeadlinesThisWeek(rfpList.map((r) => r.deadline)),
  avgResponseTime: `${analyticsData.responseTime.rifto} hrs`,
};
