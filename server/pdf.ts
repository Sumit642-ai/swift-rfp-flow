/** Server-side PDF text extraction (pdf-parse v2 / pdf.js). */
import { PDFParse } from "pdf-parse";
import { getData } from "pdf-parse/worker";

// Embed the pdf.js worker as a data URL so it survives Vercel's file tracing.
PDFParse.setWorker(getData());

export interface ExtractedPdf {
  text: string;
  pages: number;
  /** True when the PDF has (almost) no text layer, e.g. a scanned document. */
  scanned: boolean;
}

export async function extractPdfText(data: Uint8Array): Promise<ExtractedPdf> {
  const parser = new PDFParse({ data });
  try {
    const result = await parser.getText();
    // Drop pdf-parse's "-- 1 of 27 --" page markers before measuring.
    const text = result.text.replace(/^-- \d+ of \d+ --$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
    const pages = result.total ?? 0;
    // Under ~40 characters per page means there's no usable text layer.
    const scanned = text.replace(/\s/g, "").length < Math.max(100, pages * 40);
    return { text, pages, scanned };
  } finally {
    await parser.destroy();
  }
}

export function isPdf(bytes: Uint8Array): boolean {
  return bytes.length > 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46; // %PDF
}
