import { z } from "zod/v4";
import { generateJson } from "../server/llm.js";
import { fetchIsroDetails } from "../server/isro.js";
import { clamp, errorResponse, json, readJson, shortHash, UNTRUSTED_NOTE } from "../server/http.js";
import { profileBlock, tenderBlock } from "../server/prompts.js";
import { ProfileSummarySchema, RelevanceSchema, ScrapedTenderSchema } from "../shared/schemas.js";

const Body = z.object({ tender: ScrapedTenderSchema, profile: ProfileSummarySchema });

/** POST /api/relevance — score one scraped tender against the company profile. */
export async function POST(request: Request): Promise<Response> {
  try {
    const { tender, profile } = await readJson(request, Body);
    const details = await fetchIsroDetails(tender.id);

    const result = await generateJson({
      tenderId: tender.id,
      step: `relevance:${shortHash(profile)}`,
      schema: RelevanceSchema,
      effort: "low",
      maxTokens: 4000,
      system:
        "You screen public tenders for an Indian supplier. Score how well a tender fits the company: " +
        "1.0 = core product line they clearly supply; 0.5 = adjacent / partially fits; 0.0 = unrelated. " +
        "Use only the information given. Reasons must cite concrete facts (items, sector, location, eligibility). " +
        "Recommend 'skip' when the fit is weak or an eligibility requirement clearly can't be met. " +
        UNTRUSTED_NOTE,
      prompt: [
        profileBlock(profile),
        tenderBlock(
          [
            `Tender no: ${tender.id}`,
            `Buyer: ${tender.client}`,
            `Title: ${tender.title}`,
            `Bid closing: ${tender.deadline_raw}`,
            details ? `Portal details: ${details}` : "",
          ].join("\n"),
        ),
        "Return relevance_score (0-1), matched_keywords (company keywords/sectors that match), 2-4 reasons, and bid_or_skip.",
      ].join("\n\n"),
    });

    return json({ ...result, relevance_score: clamp(result.relevance_score, 0, 1) });
  } catch (err) {
    return errorResponse(err);
  }
}
