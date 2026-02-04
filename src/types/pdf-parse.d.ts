declare module "pdf2json" {
  export default class PDFParser {
    on(event: "pdfParser_dataError", callback: (errData: { parserError?: string }) => void): void;
    on(event: "pdfParser_dataReady", callback: (pdfData: {
      Pages?: Array<{
        Texts?: Array<{
          R?: Array<{ T?: string }>;
        }>;
      }>;
    }) => void): void;
    parseBuffer(buffer: Buffer): void;
  }
}
