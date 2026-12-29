// Saves the still pictures of the road from our own 3D scene, for readers who don't get the 3D.
// Run the app, then: node scripts/road-stills.mjs http://localhost:3000   (then: python3 scripts/road-stills.py)
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
const url = process.argv[2] ?? "http://localhost:3000", out = process.argv[3] ?? "road-stills"; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
await Promise.all([["wide", 1600, 900, 1], ["tall", 480, 960, 1.5]].map(async ([name, width, height, deviceScaleFactor]) => {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor }); await page.goto(url);
  await page.mouse.move(width / 2, height / 2); await page.locator('[data-scene="running"] canvas').waitFor({ timeout: 30_000 });
  await page.addStyleTag({ content: "[data-beat],[data-shade],header,button,nextjs-portal{visibility:hidden!important}[data-beat] *{visibility:hidden!important}" });
  for (const [i, p] of [0, 0.26, 0.55, 0.81, 1].entries()) {
    await page.evaluate((p) => { const r = document.querySelector("[data-chapter]"); scrollTo({ top: r.offsetTop - 64 + p * (r.offsetHeight - innerHeight + 64), behavior: "instant" }); }, p);
    await page.waitForTimeout(2200); await page.locator(".stage").screenshot({ path: `${out}/${i}-${name}.png` });
  }
}));
await browser.close();
