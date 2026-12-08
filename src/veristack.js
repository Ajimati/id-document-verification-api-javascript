/**
 * Veristack document APIs.
 *
 *   POST /document/read      classify an ID, read OCR / MRZ / barcode, crop the portrait
 *   POST /document/liveness  genuine physical document vs. screen, photocopy or edit
 *
 * Both take multipart/form-data with the front image in `images` and,
 * optionally, a second `images` file for the back.
 */
import { VeristackCore } from "./core.js";

export { VeristackError } from "./core.js";
export * from "./shared/parse.js";

export class Veristack extends VeristackCore {
  /** Raw /document/read response. Use parseRead() for a simpler shape. */
  readDocument(front, back) {
    return this.multipart("/document/read", [
      ["images", front],
      ["images", back],
    ]);
  }

  /** Raw /document/liveness response. Use parseLiveness() for a simpler shape. */
  documentLiveness(front, back) {
    return this.multipart("/document/liveness", [
      ["images", front],
      ["images", back],
    ]);
  }
}
