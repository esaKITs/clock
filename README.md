# Clock by esaKITs — Prototype 0.6.0

An interactive multilingual clock designed for language learning. Static files; no production build or dependency installation is required.

The default clock format is 12-hour. The gear menu independently controls clock format, dial AM/PM, teaching expressions, script/readings and variants. Expression choices are remembered per target language. Random times respect the selected expression types and step, and preserve answer visibility.

## Reviewed language data

`data/*.json` contains the exact v0.5 workbook rows for 11 languages × 1,440 minutes. Chinese traditional script uses the workbook's supplemental column. Each time has six expression slots in this order: `everyday`, `daypart`, `formal24`, `relative`, `special`, `military_us`. A slot is either `null` (not applicable) or `[native, kana_or_traditional, Latin]`. Latin-script languages use their native text directly.

`data/review.json` preserves the workbook's generation rules, review results, evidence, availability decisions and all 57 variant records, including the withheld Chinese 二点 variant. Source workbook SHA-256: `f747d089c0ad3ecb7a3445c3948646ebf901ccab52f8e487838cf267327c3553`.

The workbook's explicit values are authoritative; there is no competing runtime language generator. Confirmed variant rules in `lang-core.js` are opt-in and retain the base answer. Register/region variants carry a label. US military English is only enabled inside Special expressions; it is not the ordinary 24-hour reading. Unconfirmed/expert-review/withheld variants are excluded. Repeated visible expressions are merged without conflating the three variant categories.

To reproduce the data (Python + openpyxl):

```sh
python scripts/import-workbook.py /path/to/Clock_esaKITs_language_data_v0.5.xlsx
python scripts/verify-workbook.py /path/to/Clock_esaKITs_language_data_v0.5.xlsx
```

## Browser checks

Requires Node.js and Playwright. Install a Chromium browser with `npx playwright install chromium`, or set `CLOCK_BROWSER` to an installed Chromium executable, then run `npm test`. Screenshots are written to `tests/` and ignored by git.

Checks include 17,280 rendered language/script-time combinations; all eligible variant rules; noon/midnight transitions; all practice steps; random answer visibility; AM/PM; saved settings; presentation/free layout; all 11 interface languages; desktop and touch-emulated iPhone portrait/landscape; hand dragging across noon/midnight; long answers; Persian RTL and Latin LTR. These are browser emulations, not physical iPhone/Safari tests.

Before this update: preview `93d8c1e8d94d12d14d8327272f40fc90b398d1a5`; main `2ab9b14c7ec1e154210b229df9a0d8eeb268c8bc`. Only preview is updated.
