import pdfParse from "pdf-parse";

const MIN_EXTRACTABLE_CHARS = 80;

export interface PdfExtractionResult {
  text: string;
  pageCount: number;
  status: "EXTRACTED" | "NO_TEXT" | "NEEDS_OCR" | "FAILED";
  error?: string;
}

function normalizeText(text: string) {
  return text.replace(/\u0000/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

export async function extractPdfText(buffer: Buffer): Promise<PdfExtractionResult> {
  try {
    const result = await pdfParse(buffer);
    const text = normalizeText(result.text ?? "");
    const pageCount = result.numpages ?? 0;
    const alphanumeric = text.replace(/\s+/g, "");

    if (!alphanumeric) {
      return {
        text: "",
        pageCount,
        status: "NEEDS_OCR",
        error: "O PDF não possui camada de texto extraível. Provavelmente é um documento digitalizado.",
      };
    }

    if (alphanumeric.length < MIN_EXTRACTABLE_CHARS) {
      return {
        text,
        pageCount,
        status: "NO_TEXT",
        error: "Texto extraído insuficiente para análise.",
      };
    }

    return { text, pageCount, status: "EXTRACTED" };
  } catch (error) {
    return {
      text: "",
      pageCount: 0,
      status: "FAILED",
      error: error instanceof Error ? error.message : "Falha ao ler o PDF",
    };
  }
}
