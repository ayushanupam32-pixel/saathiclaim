// Draws the fictional sample papers as images. Run: npm run samples
import { chromium } from "@playwright/test";
import { SAMPLES } from "../src/lib/case/samples.ts";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1100, height: 800 }, deviceScaleFactor: 1.4 });
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
for (const p of SAMPLES.flatMap((s) => s.papers)) {
  const book = p.file.includes("passbook");
  await page.setContent(`<body style="margin:0;background:#cfd3d6"><div id="p" style="width:1000px;box-sizing:border-box;padding:56px 60px 70px;background:${book ? "#f1f6f1" : "#fcfbf7"};font:27px/1.75 Arial,sans-serif;color:#1b1f24">
  <div style="font-weight:700;font-size:33px;border-bottom:3px solid #1b1f24;padding-bottom:12px;margin-bottom:22px">${esc(p.title)}</div>
  ${p.lines.map((l) => `<div style="${book && /^\d\d\//.test(l) ? "border-top:1px solid #c5d3c7;" : ""}white-space:pre-wrap">${esc(l)}</div>`).join("")}
  <div style="margin-top:34px;font-size:19px;color:#a33">SPECIMEN. Invented paper for a demonstration.</div></div></body>`);
  await page.locator("#p").screenshot({ path: `public/samples/${p.file}` });
}
await browser.close();
console.log("Sample papers drawn");
