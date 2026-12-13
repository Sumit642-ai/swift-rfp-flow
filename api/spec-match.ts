import { z } from "zod/v4";
import { generateJson } from "../server/llm.js";
import { clamp, errorResponse, HttpError, json, readJson, shortHash, UNTRUSTED_NOTE } from "../server/http.js";
import { catalogBlock, tenderBlock } from "../server/prompts.js";
import { QuantitySchema, SkuSchema, SpecMatchSchema } from "../shared/schemas.js";

const Body = z.object({
  tenderId: z.string(),
  technical_specs: z.array(z.string()),
  quantities: z.array(QuantitySchema),
  catalog: z.array(SkuSchema),
});

const MAX_SKUS = 500;

/** POST /api/spec-match — compare tender requirements to the company's SKU catalog. */
export async function POST(request: Request): Promise<Response> {
  try {
    const body = await readJson(request, Body);
    if (!body.catalog.length) throw new HttpError(400, "no_catalog", "Upload a SKU catalog in Company Profile first.");
    if (body.catalog.length > MAX_SKUS) {
      throw new HttpError(400, "catalog_too_large", `Catalog has ${body.catalog.length} SKUs; the MVP supports up to ${MAX_SKUS}.`);
    }
    if (!body.technical_specs.length) {
      throw new HttpError(400, "no_specs", "No technical specifications were extracted from this tender.");
    }

    const result = await generateJson({
      tenderId: body.tenderId,
      step: `spec-match:${shortHash({ s: body.technical_specs, q: body.quantities, c: body.catalog })}`,
      schema: SpecMatchSchema,
      effort: "medium",
      system:
        "You are a bid engineer matching tender technical requirements to a supplier's SKU catalog. " +
        "Return exactly one row per requirement, in the order given. matched_sku must be an sku code copied " +
        "exactly from the catalog, or null. status: 'matched' = the SKU meets every stated parameter; " +
        "'partial' = same product type but one or more parameters differ or are unconfirmed; 'missing' = no suitable SKU. " +
        "match_percent (0-100) reflects how many key parameters are met. The note names the specific gap or the " +
        "parameters that match. quantity/unit: the quantity the tender asks for this line (from the quantities list), else null. " +
        UNTRUSTED_NOTE,
      prompt: [
        tenderBlock(
          "Technical requirements:\n" +
            body.technical_specs.map((s, i) => `${i + 1}. ${s}`).join("\n") +
            "\n\nQuantities:\n" +
            body.quantities.map((q) => `- ${q.item}: ${q.as_written}`).join("\n"),
        ),
        catalogBlock(body.catalog),
      ].join("\n\n"),
    });

    // Never let a hallucinated SKU code reach pricing.
    const skus = new Set(body.catalog.map((s) => s.sku));
    const rows = result.rows.map((r) => {
      const valid = r.matched_sku !== null && skus.has(r.matched_sku);
      return {
        ...r,
        matched_sku: valid ? r.matched_sku : null,
        status: valid ? r.status : "missing",
        match_percent: valid ? Math.round(clamp(r.match_percent, 0, 100)) : 0,
        note: r.matched_sku && !valid ? `${r.note} (suggested SKU "${r.matched_sku}" is not in your catalog)` : r.note,
      };
    });

    return json({ ...result, rows });
  } catch (err) {
    return errorResponse(err);
  }
}
