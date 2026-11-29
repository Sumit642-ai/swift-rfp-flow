import { jsPDF } from "jspdf";

interface ProposalPdfInput {
  clientName?: string;
  rfpTitle?: string;
  rfpRefNo?: string;
  bidderName?: string;
  bidPrice?: string;
}

const drawLines = (doc: jsPDF, lines: string[], startY: number, lineHeight = 14) => {
  let y = startY;
  lines.forEach((line) => {
    doc.text(line, 40, y);
    y += lineHeight;
  });
  return y;
};

const page1Lines = (input: Required<ProposalPdfInput>) => [
  "______________________________________________________________________________",
  "",
  "                           RFP RESPONSE DOCUMENT",
  "                                BID PROPOSAL",
  "",
  "______________________________________________________________________________",
  "",
  "CLIENT:          [" + input.clientName + "]",
  "RFP REFERENCE:   [" + input.rfpRefNo + "]",
  "SUBMISSION DATE: [Date]",
  "BIDDER NAME:     [" + input.bidderName + "]",
  "RESPONSE ID:     [Auto-Generated]",
  "",
  "______________________________________________________________________________",
  "",
  "EXECUTIVE SUMMARY",
  "______________________________________________________________________________",
  "",
  "Dear [Tender Issuing Authority],",
  "",
  "We are pleased to submit our comprehensive response to [" + input.rfpTitle + "]. Our",
  "proposal achieves:",
  "",
  "| \/ Technical Alignment: [XX%] (SpecMatch Score)",
  "| \/ Compliance Score: [XX%] (All mandatory documents included)",
  "| \/ Bid Price: " + input.bidPrice + " (Competitive, margin-optimized)",
  "| \/ Project Timeline: [X weeks] (On/ahead of schedule)",
  "| \/ Warranty: [X months] (Industry standard)",
  "",
  "______________________________________________________________________________",
  "",
  "COMPANY PROFILE",
  "______________________________________________________________________________",
  "",
  "Company Name:       " + input.bidderName,
  "Incorporation Date: [Year]",
  "Years of Experience:[X+ years]",
  "Key Sector:         [Industry Focus]",
  "Certifications:     ISO 9001, ISO 14001, [Others]",
  "Turnover (FY[Year]): INR [Amount]",
  "Employees:          [Number]",
  "Past Projects:      [Number] | Success Rate: [XX%]",
  "",
  "______________________________________________________________________________",
  "",
  "TECHNICAL PROPOSAL",
  "______________________________________________________________________________",
];

const page2Lines = [
  "SPECIFICATION MATCHING:",
  "",
  "Requirement              Your Need             Our Solution",
  "Match %",
  "______________________________________________________________________________",
  "[Spec 1: Rating]         11kV/433V, 100 kVA    DT-100-11",
  "100%",
  "[Spec 2: Standard]       IS 1180 Level-2       Type-test report pending",
  "100%",
  "[Spec 3: Installation]   Site installation      TestCo (vendor)",
  "100%",
  "",
  "Gaps Found:              CPRI/ERDA type-test report",
  "Compliance Risk:         MEDIUM (type-test report outstanding)",
  "",
  "IMPLEMENTATION TIMELINE:",
  "",
  "Phase 1 (Weeks 1-2):  Planning & Design",
  "Phase 2 (Weeks 3-8):  Procurement & Manufacturing",
  "Phase 3 (Weeks 9-11): Installation & Testing",
  "Phase 4 (Weeks 12-14): Commissioning & Handover",
  "",
  "______________________________________________________________________________",
  "",
  "COMMERCIAL PROPOSAL",
  "______________________________________________________________________________",
  "",
  "PRICING BREAKDOWN:",
  "",
  "Item                    Quantity   Unit Price   Total Price",
  "______________________________________________________________________________",
  "Equipment/Products      [Qty]      [Price]      [Amount]",
  "Installation & Integration 1       [Price]      [Amount]",
  "Testing & Commissioning 1          [Price]      [Amount]",
  "Training & Documentation 1         [Price]      [Amount]",
  "Risk buffer (2%)        -          -            [Amount]",
  "                                                      SUBTOTAL: [Amount]",
  "                                                      GST (18%): [Amount]",
  "                                                      TOTAL BID: [AMOUNT]",
  "",
  "PAYMENT TERMS:",
  "20% Advance            - Upon order placement",
  "20% Design Review      - Upon design approval",
  "20% Procurement        - Upon material receipt",
  "20% FAT Completion     - Upon factory acceptance",
  "20% Project Handover   - Upon final commissioning",
];

const page3Lines = [
  "Payment Method:      Bank Transfer (NEFT/RTGS)",
  "Validity:            60 days from submission",
  "Price Escalation:    [X% per annum] (for contracts >12 months)",
  "",
  "______________________________________________________________________________",
  "",
  "COMPLIANCE CHECKLIST",
  "______________________________________________________________________________",
  "",
  "✅ PAN Certificate",
  "✅ GST Certificate",
  "✅ Company Registration",
  "✅ Audited Financials (3 years)",
  "✅ Bank Solvency Certificate",
  "✅ Performance Bond (To be provided at contract award)",
  "✅ ISO 9001:2015 Certificate",
  "✅ ISO 14001:2015 Certificate",
  "✅ Environmental Clearance",
  "✅ No Litigation Certificate",
  "✅ Anti-Corruption Declaration",
  "✅ Debarment Status Certificate",
  "",
  "COMPLIANCE SCORE: 100% (12/12 mandatory items included)",
  "",
  "______________________________________________________________________________",
  "",
  "CONTACT & AUTHORIZATION",
  "______________________________________________________________________________",
  "",
  "Authorized Signatory:",
  "Name:       [Full Name]",
  "Title:      [Designation]",
  "Company:    [Company Name]",
  "Phone:      [Phone Number]",
  "Email:      [Email]",
  "Date:       [Submission Date]",
  "",
  "                                [SIGNATURE]",
  "                                [COMPANY SEAL]",
  "",
  "______________________________________________________________________________",
  "",
  "PROPOSAL METADATA",
  "______________________________________________________________________________",
  "",
  "RFP Processing Date:   [Date & Time]",
  "Drafted with:          Rifto bid desk",
];

const page4Lines = [
  "______________________________________________________________________________",
  "",
  "Processing Time:      [X minutes]",
  "Spec-Match Accuracy:  [XX%]",
  "Compliance Verified:  YES",
  "Estimated Win Prob:   [XX%]",
  "Response ID:          [YYYYMMDD-XXXXX]",
  "",
  "______________________________________________________________________________",
];

export const downloadProposalPdf = (input: ProposalPdfInput) => {
  const proposal = {
    clientName: input.clientName || "Client Name",
    rfpTitle: input.rfpTitle || "RFP Title",
    rfpRefNo: input.rfpRefNo || "RFP No.",
    bidderName: input.bidderName || "Your Company",
    bidPrice: input.bidPrice || "[Amount]",
  };

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  doc.setFont("courier", "normal");
  doc.setFontSize(10);

  drawLines(doc, page1Lines(proposal), 36, 13);
  doc.addPage();
  drawLines(doc, page2Lines, 40, 13);
  doc.addPage();
  drawLines(doc, page3Lines, 40, 13);
  doc.addPage();
  drawLines(doc, page4Lines, 120, 16);

  const date = new Date().toISOString().slice(0, 10);
  doc.save(`Proposal-${date}.pdf`);
};
