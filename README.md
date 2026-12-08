# ID document verification API examples for Node.js: OCR, MRZ, barcode and document liveness

[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
![Node.js 20+](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)
[![API docs](https://img.shields.io/badge/docs-veristack.id-155737)](https://veristack.id/docs?utm_source=github&utm_medium=readme&utm_campaign=id-document-verification-api-javascript&utm_content=badge#document)

Runnable Node.js examples and a browser demo for the [Veristack ID document recognition API](https://veristack.id/apis/id-document-recognition?utm_source=github&utm_medium=readme&utm_campaign=id-document-verification-api-javascript&utm_content=intro). Classify passports, ID cards and driver's licenses, extract their data with OCR, MRZ and barcode parsing, crop the portrait, and check document authenticity (screen recaptures, photocopies, portrait swaps) with document liveness. No dependencies, Node.js 20+.

**[Get an API key](https://veristack.id/get-api-key?utm_source=github&utm_medium=readme&utm_campaign=id-document-verification-api-javascript&utm_content=quicklinks)** |
**[API reference](https://veristack.id/docs?utm_source=github&utm_medium=readme&utm_campaign=id-document-verification-api-javascript&utm_content=quicklinks#document)** |
**[Try it in the browser](https://veristack.id/playground?utm_source=github&utm_medium=readme&utm_campaign=id-document-verification-api-javascript&utm_content=quicklinks)** |
**[Step-by-step guide](https://veristack.id/guides/read-id-document-mrz?utm_source=github&utm_medium=readme&utm_campaign=id-document-verification-api-javascript&utm_content=quicklinks)**

| Endpoint | What it does | Client method |
|---|---|---|
| `POST /document/read` | Classifies the ID, reads its fields, checks expiry and MRZ consistency, crops the portrait | `readDocument(front, back?)` |
| `POST /document/liveness` | Checks for screen recaptures, photocopies and portrait swaps | `documentLiveness(front, back?)` |

Both endpoints take `multipart/form-data` with the front image in `images`. Send a second
`images` file for the back side.

## Setup

```bash
cp .env.example .env     # set VERISTACK_API_KEY
```

## Command-line examples

With no arguments, each script uses the specimen documents in `samples/`.

```bash
npm run read                                  # NV license front + back
npm run read -- id_front.jpg id_back.jpg      # your own (add --json for the raw response)
npm run liveness -- passport.jpg
npm run verify -- id_front.jpg id_back.jpg    # read + liveness in parallel -> APPROVE / REVIEW / REJECT
npm run batch -- ./my-scans                   # every image in a folder -> out/documents.csv
```

`read` prints the holder and document fields, the other printed fields, the MRZ, the barcode,
the checks and the image quality. It saves every image crop (portrait, signature, page crops)
to `out/<name>/`. You can pass the portrait to the face demo's compare script to match it
against a selfie.

## Browser demo

```bash
npm run web       # http://localhost:3032
```

- **Read document:** shows the portrait, the holder fields with an expiry badge, the checks, image quality, MRZ, barcode, the page image with detected zones outlined, and the extracted crops.
- **Document liveness:** shows the genuine or not-genuine result, and each page's security groups with their individual checks and scores.
- **Full check:** runs both endpoints in parallel and shows one decision with its reasons.

The browser only talks to `web/server.js`, which adds `X-API-Key` and forwards the two document
endpoints. The page and the CLI share one parser, `src/shared/parse.js`, which the server
publishes at `/lib/parse.js`.

## Using the client

```js
import { Veristack, parseRead, parseLiveness, decide } from "./src/veristack.js";

const vs = new Veristack({ apiKey: process.env.VERISTACK_API_KEY });
const [read, live] = await Promise.all([
  vs.readDocument("front.jpg", "back.jpg").then(parseRead),
  vs.documentLiveness("front.jpg", "back.jpg").then(parseLiveness),
]);
read.fields.documentNumber;       // "I1234568"
read.portrait;                     // base64 JPEG of the face photo
decide(read, live);                // { decision: "REVIEW", reasons: ["document expired"] }
```

## Reading the responses

- In `/document/read`, check status numbers mean `1` passed, `0` failed and `2` not checked. `errorCode` is `0` when the request was processed.
- `ocr` fields depend on the document type. Documents with an MRZ or a barcode also return `mrz` and `barcode` blocks.
- A document that isn't recognised has no `documentName`.
- In `/document/liveness`, `security.overall` is `success` or `fail`. Any other value means no supported document was recognised. Each page group has either a `result` (`success`, `fail`, `notChecked`) with its own `checks`, or a `score` in percent.
- The `decide()` rules in `parse.js` are demo logic, not Veristack policy. Adapt them to your own risk rules.
- Errors: `401` means a bad key, `402` means the balance is too low, `502` means the engine is unreachable.

The sample images are specimen documents with sample data.

## Learn more

- [Product page](https://veristack.id/apis/id-document-recognition?utm_source=github&utm_medium=readme&utm_campaign=id-document-verification-api-javascript&utm_content=learn-more)
- [Guide: Read an ID document and its MRZ](https://veristack.id/guides/read-id-document-mrz?utm_source=github&utm_medium=readme&utm_campaign=id-document-verification-api-javascript&utm_content=learn-more)
- [Document Liveness API](https://veristack.id/apis/document-liveness?utm_source=github&utm_medium=readme&utm_campaign=id-document-verification-api-javascript&utm_content=learn-more)
- [KYC onboarding use case](https://veristack.id/use-cases/kyc-onboarding?utm_source=github&utm_medium=readme&utm_campaign=id-document-verification-api-javascript&utm_content=learn-more)
- [Marketplace user verification use case](https://veristack.id/use-cases/marketplace-user-verification?utm_source=github&utm_medium=readme&utm_campaign=id-document-verification-api-javascript&utm_content=learn-more)
- [API reference](https://veristack.id/docs?utm_source=github&utm_medium=readme&utm_campaign=id-document-verification-api-javascript&utm_content=learn-more#document)
- [Pricing](https://veristack.id/pricing?utm_source=github&utm_medium=readme&utm_campaign=id-document-verification-api-javascript&utm_content=learn-more)

## Other Veristack examples

- [Face recognition (JavaScript)](https://github.com/veristack-ai/face-recognition-api-javascript)
- [Face recognition (Python)](https://github.com/veristack-ai/face-recognition-api-python)
- [ID document verification (Python)](https://github.com/veristack-ai/id-document-verification-api-python)
- [Synthetic test documents (JavaScript)](https://github.com/veristack-ai/synthetic-test-documents-api-javascript)
- [Synthetic test documents (Python)](https://github.com/veristack-ai/synthetic-test-documents-api-python)

## About Veristack

[Veristack](https://veristack.id/?utm_source=github&utm_medium=readme&utm_campaign=id-document-verification-api-javascript&utm_content=about) provides developer APIs for face recognition, face liveness,
ID document verification and synthetic test documents, all behind one API key.
Questions or integration help: [veristack.id](https://veristack.id/?utm_source=github&utm_medium=readme&utm_campaign=id-document-verification-api-javascript&utm_content=contact).
