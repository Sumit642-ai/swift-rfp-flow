/**
 * ISRO e-procurement scraper (TypeScript port of backend/services/scraper_service.py,
 * so it runs as a Vercel function).
 *
 * All fetches go to the fixed eproc.isro.gov.in origin, and tender ids are checked
 * against a strict pattern, so callers cannot make the server fetch arbitrary URLs.
 */
import * as cheerio from "cheerio";
import type { ScrapedTender } from "../shared/schemas.js";
import { HttpError } from "./http.js";

const ORIGIN = "https://eproc.isro.gov.in";
const UA = "Mozilla/5.0 (compatible; RiftoTenderBot/1.0)";
const TENDER_ID = /^[A-Z]{2}\d{8,16}$/;

const MONTHS: Record<string, string> = {
  january: "01", february: "02", march: "03", april: "04", may: "05", june: "06",
  july: "07", august: "08", september: "09", october: "10", november: "11", december: "12",
};

/** "08-January-2027 15:30" -> "2027-01-08" */
export function parseIsroDate(raw: string): string | null {
  const m = raw.trim().match(/^(\d{1,2})-([A-Za-z]+)-(\d{4})/);
  if (!m) return null;
  const month = MONTHS[m[2].toLowerCase()];
  return month ? `${m[3]}-${month}-${m[1].padStart(2, "0")}` : null;
}

async function get(path: string, timeoutMs = 25_000): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`${ORIGIN}${path}`, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(timeoutMs) });
  } catch (err) {
    throw new HttpError(502, "portal_unreachable", `The ISRO portal did not respond (${(err as Error).name}). Try again shortly.`);
  }
  if (!res.ok) throw new HttpError(502, "portal_error", `The ISRO portal returned HTTP ${res.status}.`);
  return res;
}

export function assertTenderId(id: string): string {
  if (!TENDER_ID.test(id)) throw new HttpError(400, "bad_tender_id", "Invalid ISRO tender id.");
  return id;
}

export async function scanIsro(limit = 20): Promise<ScrapedTender[]> {
  const $ = cheerio.load(await (await get("/home.html")).text());
  const tenders: ScrapedTender[] = [];
  const seen = new Set<string>();

  $("tr").each((_, tr) => {
    const cells = $(tr).find("td").map((__, td) => $(td).text().replace(/\s+/g, " ").trim()).get();
    if (cells.length < 4) return;
    const [id, centre, title, closing] = cells;
    if (!TENDER_ID.test(id) || seen.has(id) || !title) return;
    seen.add(id);
    tenders.push({
      id,
      source: "isro",
      client: `ISRO – ${centre}`,
      title,
      deadline: parseIsroDate(closing),
      deadline_raw: closing,
      doc_url: `${ORIGIN}/viewDocumentPT?tenderId=${id}`,
    });
  });

  return tenders.slice(0, limit);
}

/** Item list + schedule from the portal's "View" modal: cheap context for relevance scoring. */
export async function fetchIsroDetails(id: string): Promise<string> {
  assertTenderId(id);
  try {
    const $ = cheerio.load(await (await get(`/homeTenderView?tenderId=${id}`, 15_000)).text());
    $("script, style").remove();
    return $("body").text().replace(/\s+/g, " ").trim().slice(0, 6000);
  } catch {
    return ""; // details are optional; scoring falls back to the title
  }
}

const MAX_PDF_BYTES = 25 * 1024 * 1024;

export async function fetchIsroPdf(id: string): Promise<Uint8Array> {
  assertTenderId(id);
  const res = await get(`/viewDocumentPT?tenderId=${id}`, 45_000);
  const buf = new Uint8Array(await res.arrayBuffer());
  if (buf.length > MAX_PDF_BYTES) throw new HttpError(413, "too_large", "The tender document is larger than 25 MB.");
  return buf;
}
