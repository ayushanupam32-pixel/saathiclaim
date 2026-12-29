import { expect, type Page, type ConsoleMessage } from "@playwright/test";

/** Fails a test on any console error, uncaught error or request to another site. */
export function watch(page: Page, allow: RegExp[] = []) {
  const problems: string[] = [];
  page.on("console", (m: ConsoleMessage) => { if (m.type() === "error" && !allow.some((a) => a.test(m.text()))) problems.push(`console: ${m.text()}`); });
  page.on("pageerror", (e) => problems.push(`error: ${e.message}`));
  page.on("request", (r) => { if (/^https?:/.test(r.url()) && new URL(r.url()).hostname !== "localhost") problems.push(`outside request: ${r.url()}`); });
  return () => expect(problems).toEqual([]);
}
export async function openSample(page: Page, id: string) {
  await page.goto(`/case?sample=${id}`);
  await page.getByRole("button", { name: "Read these papers" }).click();
  await expect(page.getByRole("link", { name: "Next: check the facts" })).toBeVisible({ timeout: 45_000 });
}
export async function toResults(page: Page, id: string) {
  await openSample(page, id);
  await page.getByRole("link", { name: "Next: check the facts" }).click();
  const fill = page.getByRole("button", { name: "Use the sample's answers" });
  if (await fill.waitFor({ timeout: 3000 }).then(() => true, () => false)) await fill.click();
  await page.getByRole("button", { name: "These are right" }).click();
  await expect(page.locator('[data-status="eligible"]').first()).toBeVisible();
}
export const ready = (page: Page) => page.locator('[data-status="eligible"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-rule")).sort());
