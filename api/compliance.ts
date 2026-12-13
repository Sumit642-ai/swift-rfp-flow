import { z } from "zod/v4";
import { generateJson } from "../server/llm.js";
import { errorResponse, json, readJson, shortHash, UNTRUSTED_NOTE } from "../server/http.js";
import { profileBlock, tenderBlock } from "../server/prompts.js";
import { ComplianceLlmSchema, computeRisk, ProfileSummarySchema, type ComplianceResult } from "../shared/schemas.js";

const Body = z.object({
  tenderId: z.string(),
  required_documents: z.array(z.string()),
  eligibility_criteria: z.array(z.string()),
  disqualification_clauses: z.array(z.string()),
  profile: ProfileSummarySchema,
});

/** POST /api/compliance — required documents & eligibility vs what the company has. */
export async function POST(request: Request): Promise<Response> {
  try {
    const body = await readJson(request, Body);
    const { profile, tenderId, ...tender } = body;

    if (!tender.required_documents.length && !tender.eligibility_criteria.length && !tender.disqualification_clauses.length) {
      const empty = { items: [], disqualification_flags: [] };
      const res: ComplianceResult = {
        ...empty,
        risk_level: "medium",
        risk_reason: "No documents or eligibility criteria were found in the tender; check it manually",
      };
      return json(res);
    }

    const llm = await generateJson({
      tenderId,
      step: `compliance:${shortHash(body)}`,
      schema: ComplianceLlmSchema,
      effort: "medium",
      system:
        "You check a bidder's compliance with a tender. For every required document and every eligibility criterion, " +
        "return one item (kind 'document' or 'eligibility') with status: 'present' if the company profile clearly covers it " +
        "(name the matching company document in matched_company_doc), 'missing' if the profile clearly lacks it, or 'unclear' " +
        "if the profile doesn't say (e.g. a specific turnover figure, OEM authorisation, test reports). Bid forms, " +
        "declarations and undertakings the bidder can simply sign count as 'present' with a note saying so. " +
        "For each disqualification clause, say whether it applies to this company (yes/no/unclear) and why. " +
        "Be conservative: never mark something present without evidence in the profile. " +
        UNTRUSTED_NOTE,
      prompt: [
        profileBlock(profile),
        tenderBlock(
          [
            "Required documents:",
            ...tender.required_documents.map((d) => `- ${d}`),
            "",
            "Eligibility criteria:",
            ...tender.eligibility_criteria.map((d) => `- ${d}`),
            "",
            "Disqualification clauses:",
            ...tender.disqualification_clauses.map((d) => `- ${d}`),
          ].join("\n"),
        ),
      ].join("\n\n"),
    });

    const res: ComplianceResult = { ...llm, ...computeRisk(llm) };
    return json(res);
  } catch (err) {
    return errorResponse(err);
  }
}
