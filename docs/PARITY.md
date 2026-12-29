# Feature parity

Compared with the public behaviour of the reference site. "Browser" means an automated run in Chromium (`tests/e2e`), "unit" means `npm test`, "by eye" means screenshots were looked at.

| Feature | Status | How it was tested |
|---|---|---|
| Landing page as a scroll story with 3D, a counter and steps | Done, own concept | Browser, by eye |
| Still image for reduced motion, weak devices or lost graphics | Done | Browser (reduced motion, lost graphics) |
| English and Hindi on every page | Done, Hindi needs native review | Browser, by eye |
| Phone menu, helplines, New case | Done | Browser, by eye |
| Story: who, names, what happened | Done | Browser |
| Voice typing and read aloud | Done | **Not tested**: needs a microphone and speakers |
| 48-hour checklist | Done | Built, not separately tested |
| Three sample families | Done | Browser, unit |
| Reading photos on the device, English and Hindi | Done | Browser with clean sample images. **Not tested** on real phone photos, Hindi papers or handwriting |
| Hiding personal details | Done | Browser (all sent data inspected), unit |
| Hidden orders in papers removed | Done | Browser, unit |
| Fact cards with quote, fix, see on paper | Done | Browser, by eye |
| Ranked questions and running total | Done | Browser |
| See what left the device | Done | Browser |
| Results with reasons, papers, time limits, sources | Done | Browser, unit, by eye |
| Income proof from passbook | Done | Browser |
| Compensation estimate and offer check | Done | Browser, unit |
| Plan ordered by deadline | Done | Browser |
| Letters, checks, approval, rewrite | Done; text from the **practice helper** unless a key is set | Browser |
| Print approved letters | Done | Browser print view; not on paper |
| Google Calendar links and .ics file | Done | Browser (link and file contents) |
| WhatsApp plan, QR code, copy link | Done | Browser: link opened in a second browser. QR not scanned with a phone |
| Letter fingerprints (SHA-256) | Done | Browser |
| Tracking, overdue, follow-up letters | Done | Browser |
| Encrypted save, open, download, import, delete | Done | Browser |
| Floating assistant with crisis line | Done; **practice helper** unless a key is set | Browser |
| Rules page, sources, changelog | Done | Browser |
| Official source check with human approval | Done | Run twice by hand. Daily GitHub job **not run** |
| Developer page, public API, OpenAPI file | Done | Browser |
| Rate limit (429) | Done | Browser |
| Public test page | Done | Browser |
| Installable, works offline | Done | Browser (offline); install prompt not tested |
| AI model as the live helper | Built | **Not tested**: no API key here |
| Accounts | Left out on request | |

## Mocked parts

One: the practice helper in `src/lib/ai/mock.ts`, behind the interface in `provider.ts`. It reads facts with patterns, fills letter templates and answers common questions. The rest is real logic.

## Placeholder content

- Eight invented sample papers in `public/samples`, each marked SPECIMEN (made by `scripts/make-samples.mjs`)
- Invented people: Meera and Rajan Joshi, Farida, Imran
- The assistant's name, "Mitra", and the simple app icon

The 3D sheets are drawn in code. No code, text, images, fonts or models came from the reference site.
