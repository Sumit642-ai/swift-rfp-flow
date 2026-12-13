import { createHash } from "node:crypto";
import { z } from "zod/v4";
import { generateJson } from "../server/llm.js";
import { extractPdfText, isPdf } from "../server/pdf.js";
import { assertTenderId, fetchIsroPdf } from "../server/isro.js";
import { errorResponse, HttpError, json, readJson, UNTRUSTED_NOTE } from "../server/http.js";
import { tenderBlock } from "../server/prompts.js";
import { TenderAnalysisSchema, type AnalyzeResponse } from "../shared/schemas.js";

// Vercel rejects request bodies over 4.5 MB, so uploads are capped just below that.
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
// ~100k tokens of tender text; long annexures beyond this are rarely needed for extraction.
const MAX_TEXT_CHARS = 400_000;

const IsroBody = z.object({ source: z.literal("isro"), tender_id: z.string() });

/**
 * POST /api/analyze
 *  - multipart/form-data with `file` (PDF upload), or
 *  - JSON { source: "isro", tender_id } for a scraped tender.
 */
export async function POST(request: Request): Promise<Response> {
  try {
    let bytes: Uint8Array;
    let tenderId: string;

    if ((request.headers.get("content-type") ?? "").includes("multipart/form-data")) {
      const form = await request.formData().catch(() => {
        throw new HttpError(400, "bad_request", "Could not read the uploaded file.");
      });
      const file = form.get("file");
      if (!(file instanceof Blob)) throw new HttpError(400, "bad_request", "No file was uploaded.");
      if (file.size > MAX_UPLOAD_BYTES) {
        throw new HttpError(413, "too_large", "PDF is larger than 4 MB. Please upload a smaller file.");
      }
      bytes = new Uint8Array(await file.arrayBuffer());
      tenderId = `upload-${createHash("sha256").update(bytes).digest("hex").slice(0, 16)}`;
    } else {
      const body = await readJson(request, IsroBody);
      tenderId = assertTenderId(body.tender_id);
      bytes = await fetchIsroPdf(tenderId);
    }

    if (!isPdf(bytes)) throw new HttpError(415, "not_pdf", "That file is not a PDF.");

    let extracted;
    try {
      extracted = await extractPdfText(bytes);
    } catch (err) {
      console.error("[analyze] pdf parse failed:", err);
      throw new HttpError(422, "pdf_unreadable", "This PDF could not be read (it may be corrupted or password-protected).");
    }

    if (extracted.scanned) {
      const res: AnalyzeResponse = {
        status: "scanned",
        tenderId,
        pages: extracted.pages,
        message: "Scanned document: OCR coming soon",
      };
      return json(res);
    }

    const truncated = extracted.text.length > MAX_TEXT_CHARS;
    const text = truncated ? extracted.text.slice(0, MAX_TEXT_CHARS) : extracted.text;

    const analysis = await generateJson({
      tenderId,
      step: "analysis-v1",
      schema: TenderAnalysisSchema,
      effort: "medium",
      system:
        "You extract facts from Indian public-procurement tender documents for a bidder. " +
        "Use only what the document states. If a field is not stated, return null (or an empty list); never guess. " +
        "Keep wording close to the source, and include clause/section numbers where they help. " +
        "technical_specs: one entry per distinct technical requirement (item + key parameters). " +
        "quantities: one entry per line item; set quantity to the single number to price against " +
        "(if a range or slabs are given, use the lowest firm quantity) and keep the original text in as_written. " +
        "required_documents: documents the bidder must submit. eligibility_criteria: who may bid (turnover, " +
        "experience, local-content class, registrations). disqualification_clauses: conditions that cause rejection. " +
        "deadline: bid submission due date as YYYY-MM-DD. " +
        UNTRUSTED_NOTE,
      prompt: [
        tenderBlock(text),
        truncated ? "(The document was truncated for length; extract from the part shown.)" : "",
        "Extract the tender details.",
      ].join("\n\n"),
    });

    const res: AnalyzeResponse = {
      status: "ok",
      tenderId,
      pages: extracted.pages,
      chars: extracted.text.length,
      truncated,
      analysis,
    };
    return json(res);
  } catch (err) {
    return errorResponse(err);
  }
}
