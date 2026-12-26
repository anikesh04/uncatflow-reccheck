import "server-only";
import { PDFDocument } from "pdf-lib";

export async function countPdfPages(bytes: Uint8Array): Promise<number> {
  if (bytes.byteLength === 0) {
    throw new Error("The uploaded PDF file is empty.");
  }

  try {
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: false });
    const pageCount = doc.getPageCount();
    if (pageCount < 1) {
      throw new Error("The PDF contains zero readable pages.");
    }
    return pageCount;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.toLowerCase().includes("encrypt")) {
      throw new Error(
        "This PDF is password-protected or encrypted. Remove the password and upload it again.",
      );
    }
    throw new Error(
      `Unable to read PDF page count. Ensure the file is a valid PDF. (${message})`,
    );
  }
}
