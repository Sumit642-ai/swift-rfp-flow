import type { Sku } from "../../shared/schemas";

/** Minimal RFC 4180 CSV parser (quoted fields, escaped quotes, CRLF). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text; // strip UTF-8 BOM (Excel exports)

  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((f) => f.trim() !== ""));
}

export interface CatalogParseResult {
  skus: Sku[];
  errors: string[];
}

const REQUIRED = ["sku", "name", "specs", "unit_cost"] as const;

export function parseCatalogCsv(text: string): CatalogParseResult {
  const rows = parseCsv(text);
  if (!rows.length) return { skus: [], errors: ["The file is empty."] };

  const header = rows[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  const idx = Object.fromEntries(REQUIRED.map((c) => [c, header.indexOf(c)])) as Record<(typeof REQUIRED)[number], number>;
  const missing = REQUIRED.filter((c) => idx[c] < 0);
  if (missing.length) return { skus: [], errors: [`Missing column(s): ${missing.join(", ")}. Expected: sku, name, specs, unit_cost.`] };

  const skus: Sku[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();

  rows.slice(1).forEach((r, i) => {
    const line = i + 2;
    const sku = (r[idx.sku] ?? "").trim();
    const name = (r[idx.name] ?? "").trim();
    const specs = (r[idx.specs] ?? "").trim();
    const costRaw = (r[idx.unit_cost] ?? "").replace(/[₹,\s]|INR|Rs\.?/gi, "");
    const unit_cost = Number(costRaw);
    if (!sku || !name) return errors.push(`Row ${line}: sku and name are required.`);
    if (!Number.isFinite(unit_cost) || unit_cost < 0) return errors.push(`Row ${line} (${sku}): unit_cost "${r[idx.unit_cost]}" is not a number.`);
    if (seen.has(sku)) return errors.push(`Row ${line}: duplicate sku "${sku}" skipped.`);
    seen.add(sku);
    skus.push({ sku, name, specs, unit_cost });
  });

  return { skus, errors };
}
