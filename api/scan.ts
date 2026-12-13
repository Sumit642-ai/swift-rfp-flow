import { scanIsro } from "../server/isro.js";
import { clamp, errorResponse, json } from "../server/http.js";

/** GET /api/scan?limit=20 — live tenders from the ISRO e-procurement portal. */
export async function GET(request: Request): Promise<Response> {
  try {
    const limit = clamp(Number(new URL(request.url).searchParams.get("limit") ?? 20), 1, 50);
    const tenders = await scanIsro(limit);
    return json({ tenders, scanned_at: new Date().toISOString() });
  } catch (err) {
    return errorResponse(err);
  }
}
