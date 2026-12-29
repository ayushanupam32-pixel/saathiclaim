// Copies the text-reading engine and language files into /public so nothing loads from another server.
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
mkdirSync("public/ocr/core", { recursive: true });
mkdirSync("public/ocr/lang", { recursive: true });
cpSync("node_modules/tesseract.js/dist/worker.min.js", "public/ocr/worker.min.js");
for (const f of readdirSync("node_modules/tesseract.js-core")) if (/lstm.*\.(js|wasm)$/.test(f)) cpSync(`node_modules/tesseract.js-core/${f}`, `public/ocr/core/${f}`);
// The language files carry settings for an older engine, which print warnings in the console.
// Turning those lines into comments (same length, so the file stays valid) changes nothing in the results.
for (const l of ["eng", "hin"]) {
  const data = gunzipSync(readFileSync(`node_modules/@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`));
  for (const name of ["classify_misfit_junk_penalty", "merge_fragments_in_matrix"]) {
    for (let at = data.indexOf(name); at >= 0; at = data.indexOf(name, at + 1)) data[at] = 35; // "#"
  }
  writeFileSync(`public/ocr/lang/${l}.traineddata.gz`, gzipSync(data));
}
console.log("OCR files ready in public/ocr");
