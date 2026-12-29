# Design and motion system

**The idea:** a road from a rainy night to sunrise. The story is told on that road. The work (forms, results, plan) happens on calm warm paper, once the sun is up.

## Colours

All in `src/styles/tokens.css`. Change them there and every page and the 3D road follow (`icon.svg`, `manifest.ts`, `layout.tsx` and the still car in `globals.css` have their own copies).

| Token | Colour | Used for |
|---|---|---|
| `--bg` | `#FAF9F6` warm paper | Pages, and text on dark colours (`--on-deep`) |
| `--surface` | `#FFFFFF` | Cards, papers, fields, dialogs |
| `--line` / `--field` | `#E5E7EB` / `#7B8494` | Dividers / field and button edges |
| `--primary` / `--primary-strong` | `#0F4C5C` / `#0A3642` slate teal | Logo, main buttons, links / their hover |
| `--trust` / `--trust-soft` | `#1F6E58` / `#E2F0EA` sage | Amounts, the total card, "found" badges |
| `--mark` | `#C97A1A` amber | Current step, dates, highlights. Text on it is `--on-mark`. As text, only large and on a dark colour |
| `--warn` / `--warn-soft` | `#8A4F0B` / `#FBEED9` | Deadline and "check this" tags. Amber itself is too pale to read as small text |
| `--gold` | `#F29A30` | The road's centre line in the scene and down the page. Decoration only |
| `--ink` / `--muted` | `#1F2937` / `#4B5563` | Text / helper text |
| `--night`, `--deep`, `--dawn` | `#111827`, `#0A3642`, `#FDF4E7` | The road's sky; dark panels and footer |
| `--danger` | `#B42318` | Errors, and the car's tail lights |

## Type

| Role | Font | Detail |
|---|---|---|
| Headlines and amounts | Anek Latin, Anek Devanagari | Weight 700, letter-spacing -0.02em, slightly wide (104%). Lighter since 29 Dec 2026, to feel calmer. Classes `display`, `display-2`, `figure` |
| Text | Mukta | 17px base, English and Hindi |
| Words quoted from a paper | The device's own monospace | `font-print` |

Sizes: 17, 21, 26, 33, 44, 56px, then `display` up to 128px. All fonts are free (Open Font License) and served from this site.

## Space, shape and icons

Tailwind's 4px steps; page width 76rem; corners 20px on cards, 12px on fields, 24 to 44px on big panels (`rounded-panel`), and full pills for buttons; controls at least 44px tall. Icons: Lucide only.

## Components (`src/components/ui/index.tsx`)

Button (primary, secondary, quiet, danger, paper, dark), Card (plain, `deep`), Badge, Notice, Field, Input, Select, Textarea, Check, Disclosure, Dialog, Empty. Buttons have hover, focus, pressed, disabled and `loading` states.

## Motion

| Token | Value | Use |
|---|---|---|
| `--settle` | `cubic-bezier(.16,1,.3,1)` | Things arriving |
| `--carry` | `cubic-bezier(.65,0,.35,1)` | Things changing into something else |
| `--quick` / `--calm` / `--slow` | 160 / 420 / 900ms | Feedback / changes / arrivals |
| `--stagger` | 80ms | Between items in a group |

Rules: move only `transform`, `opacity` and a link's underline size. The case steps get one small arrival and button feedback, nothing else.

## The opening chapter

| Scroll | Words | Road |
|---|---|---|
| 1 | Find what your family can claim | Night, rain, rings on the wet road. The car drives off |
| 2 | Money exists, but doesn't reach families | Rain at dusk |
| 3 | A ₹20 debit can be ₹2 lakh of insurance | Rain thins, street lights come on one by one |
| 4 | From a phone photo to a signed letter | Lights along the whole road, gold centre line, three milestones, stars and a thin moon |
| 5 | Let SaathiClaim show the way | Sunrise, birds, and a family walking on with a companion (saathi); the header turns to paper |

- **`src/lib/motion.ts`**: `BEATS` holds the timing of the whole story, 0 to 1, and `ROAD` the place of the horizon. The words and the 3D scene both read them.
- **`src/three/road-scene.tsx`** draws the road, sky, rain, lamps, trees, milestones and car in code. `looks` lists the sky and road colours at each point.
- **`src/components/landing/chapter.tsx`** holds the words and picks the version:

| Device | Version |
|---|---|
| Laptop | Full scene, 1,300 raindrops, pointer movement, smooth scroll (Lenis) |
| Phone or tablet | Same story, 420 raindrops, normal scrolling |
| Reduced motion, weak device, data saver, no 3D, or 3D lost midway | The same story as still frames, and 3D is not downloaded |

The scene loads after the page is usable: on the first touch or scroll, or after a short wait. It lowers its quality if frames get slow, then falls back to the still frames. It pauses off screen.

## How the road looks real (`src/three/nature.ts`)

Noise, trees, grass, the family and the car are painted in code when the scene starts. Nothing is downloaded. The day look (sun, haze, shadows, mist) fades in with `uDay`.
The still pictures in `public/road/` are saved from this scene. After changing how the road looks, run the app and then `scripts/road-stills.mjs` and `scripts/road-stills.py`.

## Below the road (`src/components/landing/motion.tsx`)

- **`GoldLine`** carries the centre line down the page. It changes side at each section marked `data-turn`.
- **`Brighten`** lights a sentence word by word. **`data-rise`** lifts a heading into place. **`CountUp`** counts to a total. Use it only on the landing page: amounts in a real case must show the right number from the first moment.
- With reduced motion all of them are simply shown.

## Keep these

- `data-*` and `data-testid` attributes: the browser tests use them.
- Amounts and dates come from the rules engine, never from a component. The exceptions are in `chapter.tsx`: ₹20 and ₹2,00,000 (from the PMSBY notice), and 67,387 and 205 (Supreme Court, 12 January 2024, paras 4 and 5). Check them if those sources change.
- Every text goes through `t("English", "हिन्दी")`.

After a change: `npm run build && npm run test:e2e`.

## Assets to replace

| Asset | Now | Where |
|---|---|---|
| Logo | Two hands holding a road. Redrawn as a vector from the owner's picture | `src/components/logo.tsx`, `src/app/icon.svg` |
| Sample papers | Invented and marked "Specimen" | `npm run samples` |
| Everything on the 3D road | Drawn in code | `road-scene.tsx` |
| Photos | None used. If you add one, use a real photo with consent | |
| 3D models | None used | |

## Upgrades 5 to 16 (enhance-v2)

- **Sunrise words** (`.sun-words`, `.lid`): each word rises from behind an edge, tied to the scroll by `--up`.
- **Papers and claims** (`FOUND_IN` in `landing.tsx`): `line` is where the proving line sits on the sample picture, in percent. Update it if `scripts/make-samples.mjs` changes the pictures.
- **Phone** (`.phone`): drawn in CSS. Behind it are the road stills for moments 2, 3 and 4.
- **Privacy card** (`.split`): a real range input moves `--s`. The button does the same for people who don't drag.
- **The promise**: `public/road/near-wide.webp` and `near-tall.webp` are the sunrise with the family closer (8.4 and 9.4 units from the camera, road at 0.78 and 0.66 of the width).
- **Gold line**: `GoldLine` stops at `[data-line-stop]`; `EndLine` draws the last stretch around the button.
- **In the app**: `.milestone` and `.lane` (case steps), `.plan-road` (plan), the bar on the results page. The total itself never animates.
- **Buttons** (`.go`): gold line on hover or keyboard focus; links also carry an arrow.
