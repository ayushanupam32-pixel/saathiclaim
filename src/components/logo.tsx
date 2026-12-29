import { cx } from "./ui";

const HAND = "M120 242C145 245 169 275 165 312C160 350 139 385 139 450C141 540 170 608 212 662C238 694 276 722 297 748C292 714 262 680 235 640C210 600 192 560 194 530C197 498 226 487 248 505C270 524 285 560 315 595C345 628 400 662 432 700C470 745 490 810 490 890C490 950 480 1000 467 1043C370 995 270 930 190 840C100 740 52 610 53 490C55 400 78 320 105 255C109 246 113 242 120 242Z";

/** The mark: two hands holding a road. Colours are the --logo-* values in globals.css, which change on dark backgrounds. */
export const Mark = ({ className }: { className?: string }) => (
  <svg viewBox="45 202 930 849" aria-hidden className={className}>
    <path fill="var(--logo-left)" d={HAND} />
    <path fill="var(--logo-right)" d={HAND} transform="matrix(-1 0 0 1 1020 0)" />
    <path fill="var(--logo-left)" d="M677 210C716 245 705 290 660 325C600 365 480 385 400 440C350 475 325 515 316 548L341 585L380 590C400 530 430 490 480 455C560 415 650 390 705 335C745 295 735 245 677 210Z" />
    <path fill="var(--logo-right)" d="M755 270C778 330 765 370 725 408C670 455 612 490 612 550C614 585 630 605 647 622L607 655L585 645C560 625 550 590 554 550C562 480 625 440 675 400C725 360 750 330 755 270Z" />
    <path fill="var(--logo-road)" d="M680 212C725 225 767 262 767 305C767 370 690 400 630 455C580 500 565 560 575 600C582 630 595 645 607 655C575 685 545 720 518 765C490 715 465 665 467 573H443C440 610 432 640 430 672C405 640 370 612 341 585C355 530 400 475 460 440C540 400 640 375 695 325C735 285 725 240 680 212Z" />
    <path fill="var(--logo-gap)" d="M497 480L518 482L480 537H459ZM590 415L603 420L553 458L533 455ZM678 362L690 366L650 400L632 402ZM722 318L735 316L718 342L706 345Z" />
  </svg>
);

/** The mark and the name. `full` adds the line under the name. */
export const Logo = ({ className, mark, full }: { className?: string; mark?: string; full?: boolean }) => (
  <span className={cx("logo inline-flex items-center gap-2.5 font-display font-bold tracking-tight", className)}>
    <Mark className={cx("shrink-0", mark)} />
    <span><span className="text-[var(--logo-name)]">Saathi</span><span className="font-medium text-[var(--logo-claim)]">Claim</span>
      {full && <small className="block font-sans text-xs font-medium uppercase tracking-wide text-[var(--logo-name)]">Compassionate claims guide <span aria-hidden>·</span> <span lang="hi" className="whitespace-nowrap">साथी क्लेम</span></small>}
    </span>
  </span>
);
