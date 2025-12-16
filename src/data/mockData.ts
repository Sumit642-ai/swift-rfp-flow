export const rfpData = {
  id: "RFP-2026-001",
  client: "State Power Authority",
  title: "Grid Upgrade — Transmission",
  sector: "Infrastructure",
  value_inr_cr: 4500,
  deadline: "2026-02-01",
  relevance_score: 0.92,
  summary: {
    scope: "Upgrade 220kV transmission lines, 50 km",
    deliverables: ["Supply cables", "Installation", "Testing"],
    risks: ["Land permits", "Delivery lead time"]
  },
  requirements: [
    { req: "10mm Copper Wire", match: 0.95, status: "matched", sku: "CU-10-500" },
    { req: "Safety Certification", match: 0.60, status: "review", note: "Missing safety affidavit" },
    { req: "On-site testing", match: 0.80, status: "matched", vendor: "TestCo" }
  ],
  pricing: { estimated_cost_cr: 3200, margin_pct: 12, final_bid_cr: 3584 },
  compliance: { EMD: true, GST: true, SafetyAffidavit: false, BankGuarantee: true }
};

export const rfpList = [
  {
    client: "State Power Authority",
    title: "Grid Upgrade — Transmission",
    sector: "Infrastructure",
    deadline: "2026-02-01",
    relevance: 0.92,
    relevanceLabel: "High"
  },
  {
    client: "Metro Rail Ltd",
    title: "Station HVAC",
    sector: "Construction",
    deadline: "2026-03-15",
    relevance: 0.65,
    relevanceLabel: "Med"
  },
  {
    client: "Regional Hospital",
    title: "Medical Equipment Supply",
    sector: "Healthcare",
    deadline: "2026-01-25",
    relevance: 0.42,
    relevanceLabel: "Low"
  }
];

export const analyticsData = {
  responseTime: {
    manual: 144,
    rifto: 16,
    manualLabel: "~6 days",
    riftoLabel: "~16 hours",
    reduction: "60–70%"
  },
  timeAllocation: {
    manual: { lowValue: 80, highValue: 20 },
    rifto: { lowValue: 20, highValue: 80 }
  },
  winRate: [
    { month: "Month 0", rate: 22 },
    { month: "Month 3", rate: 30 },
    { month: "Month 6", rate: 34 }
  ],
  roi: {
    avgRfpsYear: 120,
    teamHoursManual: 28,
    teamHoursRifto: 9,
    hourlyBlendedCost: 2500,
    annualSaving: "₹45,00,000 (₹45 Lakh)"
  }
};
