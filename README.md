<div align="center">

  <img src="docs/images/banner.webp" alt="SaathiClaim: compassionate claims guide" width="720"/>

  <h1>SaathiClaim</h1>

  <p><b>Find what your family can claim after a road accident.</b></p>

  <p>
    SaathiClaim helps families in India after a road accident. They take photos of the papers
    they already have. The app finds the claims that fit, using rules from official government
    sites, and writes a letter for each one. In English and Hindi.
  </p>

  <p>
    <a href="https://saathiclaim.vercel.app"><img src="https://img.shields.io/badge/Live-saathiclaim.vercel.app-0F4C5C?style=for-the-badge" alt="Live site" /></a>
    <img src="https://img.shields.io/badge/Next.js-16-111827?style=for-the-badge" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/TypeScript-1F6E58?style=for-the-badge" alt="TypeScript" />
    <img src="https://img.shields.io/badge/English%20%2B%20Hindi-C97A1A?style=for-the-badge" alt="English and Hindi" />
  </p>

</div>

---

## Overview

After an accident, money may be due from several places: an accident fund, an insurer, a bank account, an employer. Families often don't hear about it. A ₹20 yearly debit in a passbook can mean ₹2 lakh of accident insurance.

The gap is large. The Supreme Court of India noted 67,387 hit-and-run accidents in 2022, while the hit-and-run scheme received 205 claims in 2022-23 ([judgment, January 2024](https://api.sci.gov.in/supremecourt/2012/20376/20376_2012_7_1501_49426_Judgement_12-Jan-2024.pdf)).

SaathiClaim starts from the papers a family already has: a police report (FIR), a bank passbook, an insurance policy, a hospital paper or a salary slip.

> **Test version.** The rules and letters have not been reviewed by a lawyer, and the Hindi has not been checked by a native speaker. SaathiClaim gives information, not legal advice. Free legal aid in India: **15100** (NALSA).

---

## Features

- **Photo reading on the device**, in English and Hindi. Photos are never uploaded
- **11 schemes and rights checked**, including hit-and-run compensation, the Accident Tribunal, PMSBY, PMJJBY, RuPay card cover, owner-driver cover and work accidents. If no official amount could be confirmed, the app says so and leaves it out of the total
- **Proof for every fact**, shown beside the words it came from, so the family can fix mistakes
- **Letters for each claim**, ready to check, sign and print
- **A plan with last dates first**, with calendar reminders and WhatsApp sharing
- **Tracking**, with follow-up letters when an office is late
- **Offer check**, which compares an insurer's offer with an estimate
- **Ask Mitra**, a helper for questions, with a crisis line built in
- **Private by design**: no accounts, personal details hidden before any text is sent, and an encrypted save on the device
- **Works offline** after the first visit, with reduced-motion support
- **Public rules API** for other apps

---

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/images/home.webp" alt="Home page: a rainy road at night" width="100%"/><p align="center"><em>Home</em></p></td>
    <td width="50%"><img src="docs/images/papers.webp" alt="Three papers and the claims found in them" width="100%"/><p align="center"><em>Three papers, five claims</em></p></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/check.webp" alt="Checking the facts found in the papers" width="100%"/><p align="center"><em>Check the facts</em></p></td>
    <td width="50%"><img src="docs/images/results.webp" alt="The claims that look ready and their total" width="100%"/><p align="center"><em>What the family can claim</em></p></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/plan.webp" alt="A plan with the last dates first" width="100%"/><p align="center"><em>The plan</em></p></td>
    <td width="50%"><img src="docs/images/privacy.webp" alt="What stays on the phone and what is checked online" width="100%"/><p align="center"><em>What leaves the phone</em></p></td>
  </tr>
</table>

<p align="center">
  <img src="docs/images/phone-english.webp" width="30%" alt="Home page on a phone in English">
  &nbsp;&nbsp;
  <img src="docs/images/phone-hindi.webp" width="30%" alt="Home page on a phone in Hindi">
  <br><em>On a phone, in English and Hindi</em>
</p>

The families and papers shown are invented.

---

## Tech Stack

**App**

- Next.js 16 (App Router) with React 19
- TypeScript
- Tailwind CSS 4
- Zod for checking all input

**Reading papers**

- Tesseract.js, running in the browser, with English and Hindi language files

**AI helper**

- An optional AI model, through the Anthropic API. It needs an API key
- Built-in patterns and templates when there is no key, as on the live site today

**Motion and 3D**

- Three.js with React Three Fiber
- GSAP and Lenis

**Tests and hosting**

- Vitest and Playwright
- Vercel

---

## Architecture

| Part | Folder | What it does |
|---|---|---|
| **Pages** | `src/app`, `src/components` | The landing page, the six case steps, the offer check and the rules page |
| **Documents** | `src/lib/documents` | Reads photos, hides personal details, removes hidden instructions and finds facts. The photo itself never leaves the device |
| **Rules engine** | `src/lib/rules` | Decides every claim, amount and deadline from official rules written in code |
| **AI helper** | `src/lib/ai` | Finds facts in the text, drafts letters and answers questions. **It never sets an amount or a deadline** |
| **Case** | `src/lib/case` | Keeps the case on the device: encrypted save, sharing, calendar and samples |

---

## Data Flow

```mermaid
flowchart TD
  A[Photo of a paper] --> B[Read on the device]
  B --> C[Names and numbers hidden]
  C --> D[Facts found, each with its quote]
  D --> E[Family checks and fixes the facts]
  E --> F[Rules engine: official rules in code]
  F --> G[Claims, amounts and last dates]
  G --> H[Letters, plan and tracking]
```

1. **Photo**: the family adds photos. The browser reads the text itself.
2. **Hiding**: names, phone, Aadhaar, PAN, account and vehicle numbers are replaced before any text is sent.
3. **Facts**: a fact is kept only if its quote really appears in the paper.
4. **Check**: the family confirms or fixes each fact.
5. **Rules**: the engine compares the facts with every rule and gives the reason for each result.
6. **Letters and plan**: names are filled back in on the device, and claims with a last date come first.

---

## Project Structure

```
saathiclaim/
├── src/
│   ├── app/              # Pages and API routes
│   ├── components/
│   │   ├── landing/      # The road story on the home page
│   │   ├── case/         # The six case steps
│   │   ├── assistant/    # Ask Mitra
│   │   ├── pages/        # Offer check, rules, developers and more
│   │   ├── ui/           # Buttons, cards and fields
│   │   └── logo.tsx
│   ├── lib/
│   │   ├── rules/        # Rules, official sources, engine, calculator
│   │   ├── documents/    # Photo reading, hiding details, finding facts
│   │   ├── ai/           # AI model and the built-in helper
│   │   ├── case/         # Saving, sharing, calendar, samples
│   │   └── checks/       # Checks shared by /evals and the tests
│   ├── three/            # The 3D road
│   └── styles/           # Colours, sizes and spacing
├── tests/                # Unit tests and browser tests
├── scripts/              # Sample papers, source check, build helpers
├── data/                 # Last result of the official source check
├── docs/                 # Design notes, feature list, images
└── public/               # Road pictures and sample papers
```

---

## Installation

### Prerequisites

- Node.js 22 or newer

### Steps

```bash
git clone https://github.com/ayushanupam32-pixel/saathiclaim.git
cd saathiclaim
npm install
npm run dev
```

Open http://localhost:3000. The app runs without any keys.

For a production build, run `npm run build`, then `npm start`.

---

## Usage

1. Choose **Start your case**, or **See a sample** to try an invented family.
2. Say who was in the accident and what happened.
3. Add photos of any papers you have.
4. Check the facts and fix anything that's wrong.
5. See what looks ready to claim, and why.
6. Print the letters, follow the plan and track each claim.

### Rules API

```bash
curl https://saathiclaim.vercel.app/api/v1/rules
```

| Route | Method | What it does |
|---|---|---|
| `/api/v1/rules` | GET | Lists every rule with its official sources |
| `/api/v1/evaluate` | POST | Checks facts against every rule |
| `/api/v1/compensation` | POST | Estimates tribunal compensation |

Details are on the [developer page](https://saathiclaim.vercel.app/developers). Never send names to the API.

---

## Configuration

Everything is optional. Copy `.env.example` to `.env.local`.

| Name | What it does |
|---|---|
| `ANTHROPIC_API_KEY` | Turns on the AI model for finding facts, writing letters and answering questions |
| `ANTHROPIC_MODEL` | Which AI model to use. The default is in `.env.example` |
| `RATE_LIMIT_PER_MINUTE` | Requests per minute, per address, for each API route. Default 40 |

The AI connection is built but has not been tested with a live key. The default model needs 30-day data retention at Anthropic, and refused requests are retried on another model. Only masked text is sent.

---

## Testing

40 unit tests and 25 browser tests.

```bash
npm test             # rules, documents, safety, random cases
npm run typecheck
npm run lint
npx playwright install chromium   # once
npm run build && npm run test:e2e # every flow in a real browser
```

---

## Keeping the Rules Current

Amounts and deadlines come only from government and regulator sites, listed in `src/lib/rules/sources.ts` and shown at `/rules`.

```bash
npm run sources:check                 # which official pages changed?
npm run sources:approve -- hitRunPib  # accept a page after reading it
```

`.github/workflows/check-sources.yml` runs the check every morning and opens a pull request when a page changed. **It never changes a rule by itself.** Read the page, edit `src/lib/rules/registry.ts`, add a line to the changelog there, run the tests, then approve.

### What needs a person

- Four official links can't be opened by the automatic check (the sites block it or have a broken certificate). Read these by hand: 2019 Motor Vehicles Act, IRDAI owner-driver circular, PMSBY rules, PMJJBY rules. See `data/source-status.json`.
- The IRDAI ₹15 lakh circular and the 2019 Act text were confirmed through search results, because the sites refused a direct download.
- RuPay's 90-day conditions come from an official FAQ for 2016-17. No newer official copy was found.
- Interim relief and gig-worker cover have no confirmed official amount. They are marked unverified and never counted.
- No official last date was found for PMSBY, PMJJBY or hit-and-run claims, so the app says that.
- The start date used for the 2026 change to claim time limits (section 166) came from secondary sources.
- Before real families use it: have a lawyer review the rules and letters, and a native speaker review the Hindi.

---

## Privacy and Security

- Photos are read in the browser and never uploaded. They are kept in memory only.
- Names, phone, Aadhaar, PAN, account and vehicle numbers are replaced before any text is sent.
- The browser itself blocks requests to other sites (Content Security Policy).
- A saved case is encrypted with the user's passphrase (AES-GCM, PBKDF2 with 600,000 rounds). A forgotten passphrase can't be recovered.
- Shared links carry facts only, no names, after the `#`, which browsers don't send to servers.
- All API input is validated. The rate limit is kept in memory per server, so use a shared store if you run several.

---

## Project Status

Live as a test version at [saathiclaim.vercel.app](https://saathiclaim.vercel.app). Changes go online with `vercel deploy --prod`.

Still to do:

- Legal review of the rules and letters
- Hindi review by a native speaker
- Testing on real phones with real paper photos
- Turning on and testing the AI model

---

## Acknowledgments

- Official sources: PIB, Ministry of Road Transport and Highways, Supreme Court of India, eGazette, IRDAI, Jan Suraksha, PMJDY, Ministry of Labour, ESIC and RBI. SaathiClaim is not connected to or endorsed by any of them
- Open-source tools listed under [Tech Stack](#tech-stack)
- Fonts: Anek and Mukta (Open Font License)
