import { getModel } from "../server/llm.js";
import { json } from "../server/http.js";

/** GET /api/health — config check without exposing secrets. */
export function GET(): Response {
  return json({ ok: true, model: getModel(), llm_configured: Boolean(process.env.ANTHROPIC_API_KEY) });
}
