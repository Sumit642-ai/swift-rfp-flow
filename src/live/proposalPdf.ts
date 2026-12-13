import { jsPDF } from "jspdf";

export interface LiveProposalPdf {
  bidderName: string;
  clientName: string;
  tenderTitle: string;
  tenderRef: string;
  sections: { heading: string; body: string }[];
}

/** jsPDF's built-in fonts have no ₹ glyph. */
const pdfSafe = (s: string) => s.replace(/₹\s?/g, "Rs. ").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-");

export function downloadLiveProposalPdf(input: LiveProposalPdf): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const margin = 50;
  const width = doc.internal.pageSize.getWidth() - margin * 2;
  const bottom = doc.internal.pageSize.getHeight() - margin;
  let y = margin;

  const write = (text: string, size: number, style: "normal" | "bold" = "normal", gap = 4) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    const lineH = size * 1.35;
    for (const line of doc.splitTextToSize(pdfSafe(text), width) as string[]) {
      if (y + lineH > bottom) {
        doc.addPage();
        y = margin;
      }
      doc.text(line, margin, y);
      y += lineH;
    }
    y += gap;
  };

  write("BID PROPOSAL", 18, "bold", 8);
  write(`Tender: ${input.tenderTitle}`, 11, "bold");
  write(`Reference: ${input.tenderRef}`, 10);
  write(`Submitted to: ${input.clientName}`, 10);
  write(`Submitted by: ${input.bidderName}`, 10);
  write(`Date: ${new Date().toLocaleDateString("en-IN")}`, 10, "normal", 16);

  for (const s of input.sections) {
    write(s.heading.toUpperCase(), 12, "bold", 6);
    for (const para of s.body.split(/\n/)) write(para || " ", 10, "normal", 2);
    y += 12;
  }

  const safeName = input.tenderRef.replace(/[^A-Za-z0-9_-]+/g, "_").slice(0, 60);
  doc.save(`Proposal_${safeName}.pdf`);
}
