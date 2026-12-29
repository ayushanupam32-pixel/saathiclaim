import { type Page, expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openSample, ready, toResults, watch } from "./helpers";

test("hit-and-run family: photos to letters, sharing and dates", async ({ page, context }) => {
  const clean = watch(page);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const sent: string[] = [];
  page.on("request", (r) => { if (r.method() === "POST") sent.push(r.postData() ?? ""); });
  await openSample(page, "meera");
  await expect(page.getByRole("listitem").filter({ hasText: "personal details hidden" })).toHaveCount(3);
  await page.getByRole("link", { name: "Next: check the facts" }).click();
  await page.getByRole("button", { name: /Show all/ }).click();
  await page.locator('[data-fact="accidentDate"]').getByRole("button", { name: "See it on the paper" }).click();
  await expect(page.getByTestId("mark")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByText("See exactly what left this device").click();
  await expect(page.getByTestId("ai-saw")).not.toContainText(/Joshi|300400500600|ZZ 01/);
  const fill = page.getByRole("button", { name: "Use the sample's answers" });
  if (await fill.isVisible()) await fill.click();
  await page.getByRole("button", { name: "These are right" }).click();
  await expect(page.locator('[data-status="eligible"]').first()).toBeVisible();
  await expect(page.getByTestId("total")).toHaveText("₹23,00,000");
  expect(await ready(page)).toEqual(["BANK_BALANCE", "HIT_RUN", "OWNER_PA", "PMJJBY", "PMSBY", "RUPAY"]);
  await expect(page.getByText("Income proof from the passbook")).toBeVisible();

  await page.getByRole("link", { name: "Make my plan" }).click();
  await page.getByRole("button", { name: "Write 6 letters" }).click();
  await expect(page.locator("[data-letter]")).toHaveCount(6, { timeout: 20_000 });
  const letter = page.locator('[data-letter="HIT_RUN"]');
  await expect(letter).toContainText("Meera Joshi");
  await expect(letter).toContainText("₹2,00,000");
  await letter.getByRole("checkbox").check();
  await page.getByText("Prove a letter hasn't been changed").click();
  await page.getByRole("button", { name: "Show fingerprints" }).click();
  await expect(page.locator("code").first()).toHaveText(/^[0-9a-f]{64}$/);

  await page.evaluate(() => { window.print = () => { document.body.dataset.printed = "1"; }; });
  await page.getByRole("button", { name: "Print 1 approved letters" }).click();
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".print-area")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your plan" })).toBeHidden();
  await page.emulateMedia({ media: "screen" });
  await page.evaluate(() => dispatchEvent(new Event("afterprint")));

  const [ics] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download all dates" }).click()]);
  expect(readFileSync(await ics.path(), "utf8").match(/BEGIN:VEVENT/g)).toHaveLength(6);
  await expect(page.getByRole("link", { name: "Add to Google Calendar" }).first()).toHaveAttribute("href", /calendar\.google\.com/);
  expect(decodeURIComponent((await page.getByRole("link", { name: "Send plan on WhatsApp" }).getAttribute("href"))!)).not.toMatch(/Joshi/);

  await page.getByRole("button", { name: "Open on another phone" }).click();
  await expect(page.getByAltText("QR code for this case")).toBeVisible();
  await page.getByRole("button", { name: "Copy the link" }).click();
  const url = await page.evaluate(() => navigator.clipboard.readText());
  const other = await (await context.browser()!.newContext()).newPage();
  await other.goto(url);
  await expect(other.locator('[data-status="eligible"]').first()).toBeVisible();
  await expect(other).toHaveURL(/\/case\/owed$/);
  expect(await other.evaluate(() => sessionStorage.getItem("saathiclaim.case"))).not.toContain("Joshi");
  await other.context().close();

  expect(sent.join()).not.toMatch(/Joshi|Meera|Rajan|300400500600|ZZ 01/);
  clean();
});

test("injured worker", async ({ page }) => {
  const clean = watch(page);
  await toResults(page, "farida");
  await expect(page.getByTestId("total")).toHaveText("₹2,50,000");
  expect(await ready(page)).toEqual(["EMPLOYER", "MACT", "PM_RAHAT"]);
  clean();
});

test("orders hidden in a paper are shown and ignored", async ({ page }) => {
  const clean = watch(page);
  await openSample(page, "imran");
  await expect(page.getByText("This paper tried to give the computer orders. We ignored them.")).toBeVisible();
  await page.getByRole("link", { name: "Next: check the facts" }).click();
  const fill = page.getByRole("button", { name: "Use the sample's answers" });
  if (await fill.waitFor({ timeout: 3000 }).then(() => true, () => false)) await fill.click();
  await page.getByRole("button", { name: "These are right" }).click();
  await expect(page.getByTestId("total")).toHaveText("₹7,00,000");
  await expect(page.getByRole("heading", { name: "What could the Tribunal award?" })).toBeVisible();
  clean();
});

test("tracking: overdue claim, follow-up letter, locked save", async ({ page }) => {
  const clean = watch(page);
  await toResults(page, "meera");
  await page.goto("/case/track");
  const card = page.locator('[data-track="PMSBY"]');
  await card.getByLabel("Status").selectOption("filed");
  await expect(card).toContainText("Answer due 19 Jan 2027");
  await card.getByLabel("Date you filed").fill("2027-05-01");
  await expect(card.getByRole("alert")).toHaveText("Choose a date up to today.");
  await card.getByLabel("Date you filed").fill("2026-11-10");
  await expect(card.getByRole("alert")).toHaveText("This is before the accident. Check the date.");
  await card.getByLabel("Status").selectOption("rejected");
  await card.getByRole("button", { name: "Write a follow-up letter" }).click();
  await expect(card.locator('[data-letter="PMSBY:1"]')).toContainText("The Branch Manager");
  await card.getByRole("button", { name: "I did this and it didn't help" }).click();
  await expect(card).toContainText("CPGRAMS");
  const bank = page.locator('[data-track="BANK_BALANCE"]');
  await bank.getByLabel("Status").selectOption("filed");
  await bank.getByLabel("Date you filed").fill("2026-12-01");
  await expect(bank).toContainText("4 days late");
  await expect(bank).toContainText("Principal Nodal Officer");

  await page.getByRole("button", { name: "Save on this device" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "at least 8" })).toBeVisible();
  await page.getByLabel("Passphrase").fill("blue river stone");
  await page.getByRole("button", { name: "Save on this device" }).click();
  await expect(page.getByText("Locked and saved on this device.")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("saathiclaim.saved"))).not.toMatch(/Joshi|PMSBY/);
  await page.getByLabel("Passphrase").fill("blue river stone");
  const [f] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download locked file" }).click()]);
  const path = await f.path();

  await page.getByRole("button", { name: "New case" }).click();
  await page.getByRole("button", { name: "Clear and start new" }).click();
  await expect(page).toHaveURL(/story/);
  await page.goto("/case/track");
  await expect(page.getByText("No claims to track yet")).toBeVisible();
  await page.getByLabel("Passphrase").fill("wrong wrong wrong");
  await page.getByRole("button", { name: "Open saved case" }).click();
  await expect(page.getByText("That passphrase doesn't open this case.")).toBeVisible();
  await page.getByLabel("Passphrase").fill("blue river stone");
  await page.getByLabel("Case file").setInputFiles(path);
  await expect(page.getByText("Your case is open.")).toBeVisible();
  await expect(bank).toContainText("4 days late");
  await page.getByText("Delete the saved copy").click();
  await page.getByRole("button", { name: "Delete saved copy" }).click();
  expect(await page.evaluate(() => localStorage.getItem("saathiclaim.saved"))).toBeNull();
  clean();
});

test("own story without papers, fixing facts, empty states, bad files", async ({ page }) => {
  const clean = watch(page);
  await page.goto("/case/owed");
  await expect(page.getByText("Nothing to show yet")).toBeVisible();
  await page.goto("/case/plan");
  await expect(page.getByText("Your plan starts with a claim")).toBeVisible();
  await page.goto("/case/story");
  await page.getByRole("button", { name: "Next: add papers" }).click();
  await expect(page.getByText("Choose who was in the accident.")).toBeVisible();
  await page.getByText("My father", { exact: true }).click();
  await page.getByLabel("Their name").fill("Ramesh Kumar");
  await page.getByLabel("What happened?").fill("My father Ramesh was walking and a car hit him and ran away. He died. He was 52 years old.");
  await page.getByRole("button", { name: "Next: add papers" }).click();
  await expect(page).toHaveURL(/papers/);
  await page.getByLabel("Choose photos").setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
  await expect(page.getByText("We couldn't read these")).toBeVisible();
  await page.getByLabel("Choose photos").setInputFiles({ name: "broken.png", mimeType: "image/png", buffer: Buffer.from("not an image") });
  await expect(page.getByText("broken.png")).toBeVisible();
  await page.getByRole("link", { name: "Continue without papers" }).click();
  await expect(page.locator('[data-fact="victimAge"]')).toContainText("52");
  await expect(page.getByTestId("ai-saw")).not.toContainText("Ramesh");
  await expect(page.getByRole("heading", { name: "When did the accident happen?" })).toBeVisible();
  const today = await page.evaluate(() => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(Date.now() - 5 * 864e5)));
  await page.getByLabel("When did the accident happen?").fill(today);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("total")).toHaveText("₹2,00,000");
  await page.locator('[data-fact="victimAge"]').getByRole("button", { name: /Fix/ }).click();
  await page.locator('[data-fact="victimAge"]').getByRole("textbox").fill("abc");
  await page.locator('[data-fact="victimAge"]').getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Enter a number, such as 38.")).toBeVisible();
  await page.locator('[data-fact="victimAge"]').getByRole("textbox").fill("53");
  await page.locator('[data-fact="victimAge"]').getByRole("button", { name: "Save" }).click();
  await expect(page.locator('[data-fact="victimAge"]')).toContainText("53");
  await page.goto("/case#c=broken");
  await page.reload();
  await expect(page.getByText("This link is damaged")).toBeVisible();
  clean();
});

test("a photo from the device is read, and the plan puts dated claims first", async ({ page }) => {
  const clean = watch(page);
  await page.goto("/case/papers");
  await page.getByLabel("Choose photos").setInputFiles(["public/samples/meera-fir.png", "public/samples/meera-passbook.png"]);
  await expect(page.getByText(/facts found/)).toHaveCount(2, { timeout: 40_000 });
  await page.getByRole("link", { name: "Next: check the facts" }).click();
  await expect(page.locator('[data-fact="accidentDate"]')).toContainText("28 Nov 2026");
  clean();
  await toResults(page, "meera");
  await page.getByRole("link", { name: "Make my plan" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Go to:" }).first()).toContainText("RuPay");
});

test("a tilted photo of a passbook printed in boxes is read", async ({ page }) => {
  const done = watch(page);
  await page.goto("/case/papers");
  await page.getByLabel("Choose photos").setInputFiles("tests/fixtures/boxed-passbook.jpg");
  await expect(page.getByRole("link", { name: "Next: check the facts" })).toBeVisible({ timeout: 30_000 });
  const c = await page.evaluate(() => JSON.parse(sessionStorage.getItem("saathiclaim.case")!));
  expect(c.docs[0].parsed.kind).toBe("passbook");
  expect(c.facts).toMatchObject({ bankBalance: 49600, hasRupayJanDhan: true });
  const text: string = c.docs[0].masked.join("\n");
  for (const row of [/01\/06\/2026 PMSBY.* 20\.00/, /01\/06\/2026 PMJJBY.* 436\.00/, /24\/11\/2026 POS RUPAY/]) expect(text).toMatch(row);
  expect(text.match(/^\W*\d\d\/\d\d\/2026 /gm)).toHaveLength(17);
  done();
});

test.describe("photo reader trouble", () => {
  test.use({ serviceWorkers: "block" });
  const add = async (page: Page) => { await page.goto("/case/papers"); await page.getByLabel("Choose photos").setInputFiles("public/samples/meera-fir.png"); };
  test("a dropped download is tried again", async ({ page, context }) => {
    let calls = 0;
    await context.route("**/ocr/lang/eng*", (r) => (calls++ === 0 ? r.abort() : r.continue()));
    await add(page);
    await expect(page.getByRole("link", { name: "Next: check the facts" })).toBeVisible({ timeout: 30_000 });
    expect(calls).toBe(2);
  });
  test("a download that keeps failing ends with a message, not a frozen page", async ({ page, context }) => {
    await context.route("**/ocr/lang/eng*", (r) => r.abort());
    await add(page);
    await expect(page.getByText("We couldn't read these")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByLabel("Choose photos")).toBeAttached();
  });
});
