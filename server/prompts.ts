import { COMPANY_DOCS, type ProfileSummary, type Sku } from "../shared/schemas.js";

export function profileBlock(p: ProfileSummary): string {
  const have = COMPANY_DOCS.filter((d) => p.docs[d.key]).map((d) => d.label);
  const lack = COMPANY_DOCS.filter((d) => !p.docs[d.key]).map((d) => d.label);
  return [
    "<company_profile>",
    `Company name: ${p.company_name || "(not set)"}`,
    `Sectors: ${p.sectors.join(", ") || "(none)"}`,
    `Keywords / capabilities: ${p.keywords.join(", ") || "(none)"}`,
    `Locations served: ${p.locations.join(", ") || "(none)"}`,
    `Annual turnover band: ${p.turnover_band || "(not set)"}`,
    `MSE registered: ${p.is_mse ? "yes" : "no"}`,
    `Documents the company HAS: ${have.join(", ") || "(none)"}`,
    `Documents the company does NOT have: ${lack.join(", ") || "(none)"}`,
    "</company_profile>",
  ].join("\n");
}

export function catalogBlock(catalog: Sku[]): string {
  const lines = catalog.map((s) => `${s.sku} | ${s.name} | ${s.specs} | unit_cost=${s.unit_cost}`);
  return ["<sku_catalog>", "sku | name | specs | unit_cost (INR)", ...lines, "</sku_catalog>"].join("\n");
}

export function tenderBlock(text: string): string {
  return `<tender_document>\n${text}\n</tender_document>`;
}
