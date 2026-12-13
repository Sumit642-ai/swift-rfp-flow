import { z } from "zod/v4";
import { generateJson } from "../server/llm.js";
import { errorResponse, HttpError, json, readJson, shortHash, UNTRUSTED_NOTE } from "../server/http.js";
import { profileBlock, tenderBlock } from "../server/prompts.js";
import { ProfileSummarySchema, ProposalSchema, SpecMatchSchema, TenderAnalysisSchema } from "../shared/schemas.js";

const Body = z.object({
  tenderId: z.string(),
  analysis: TenderAnalysisSchema,
  spec_match: SpecMatchSchema.nullable(),
  profile: ProfileSummarySchema,
  refresh: z.boolean().optional(),
});

/** POST /api/proposal — draft the proposal sections from extracted data only. */
export async function POST(request: Request): Promise<Response> {
  try {
    const { tenderId, analysis, spec_match, profile, refresh } = await readJson(request, Body);
    if (!profile.company_name.trim()) {
      throw new HttpError(400, "no_profile", "Add your company name in Company Profile first.");
    }

    const result = await generateJson({
      tenderId,
      step: `proposal:${shortHash({ analysis, spec_match, profile })}`,
      schema: ProposalSchema,
      effort: "medium",
      refresh,
      system:
        `You write tender bid responses on behalf of the bidder, ${profile.company_name}. ` +
        `The bidder is always ${profile.company_name}; never mention Rifto or any software tool. ` +
        "Use ONLY facts in the tender data, the spec-match results and the company profile provided. " +
        "Do not invent certifications, past projects, delivery times, prices or figures. Where a needed fact is " +
        "not provided, write a bracketed placeholder such as [delivery period in weeks] for the bidder to fill. " +
        "Be honest about partial or missing spec matches (offer to confirm or propose alternatives). " +
        "Plain text, formal Indian public-procurement tone, short paragraphs; use '- ' bullets where helpful, no markdown headings. " +
        "executive_summary: 120-200 words. technical_response: a point-by-point response to each requirement, " +
        "citing the offered SKU where matched. compliance_annex: a list of each required document / eligibility " +
        "criterion with 'Enclosed' if the profile shows the company has it, otherwise '[To be arranged]'. " +
        UNTRUSTED_NOTE,
      prompt: [
        profileBlock(profile),
        tenderBlock(JSON.stringify(analysis, null, 1)),
        `<spec_match>\n${spec_match ? JSON.stringify(spec_match.rows, null, 1) : "(spec-match not run)"}\n</spec_match>`,
        "Draft the three proposal sections.",
      ].join("\n\n"),
    });

    return json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
