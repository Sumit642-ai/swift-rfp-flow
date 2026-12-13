import type { ProfileSummary } from "./schemas";

/**
 * The sample bidder used by the e2e script and the "Load sample company" button.
 * Keep the two in step: cached AI answers are keyed on this exact profile.
 */
export const SAMPLE_PROFILE: ProfileSummary = {
  company_name: "Shakti Power Systems Pvt Ltd",
  sectors: ["Electrical equipment", "Wires & cables", "Power distribution", "Aerospace interconnect"],
  keywords: ["PTFE wire", "hook-up wire", "twisted pair", "coaxial cable", "transformer", "switchgear", "LED lighting"],
  locations: ["Gujarat", "Maharashtra", "Karnataka", "Pan-India"],
  turnover_band: "₹5–25 Cr",
  is_mse: true,
  docs: { gst: true, pan: true, emd: true, bank_guarantee: true, iso: true, mse_udyam: true, past_experience: false },
};

export const SAMPLE_CATALOG_FILE = "sample-sku-catalog.csv";
