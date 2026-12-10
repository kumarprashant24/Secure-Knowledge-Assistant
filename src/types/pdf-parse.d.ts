declare module 'pdf-parse' {
  interface PdfData {
    text: string;
  }
  export default function pdfParse(buffer: Buffer): Promise<PdfData>;
}