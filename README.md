# Ngozi app (Expo Go, SDK 58)

Skin colour measurement with a printed calibration card (Rangi), run entirely on the phone.

## Run
1. `npm install`
2. `npx expo start`, then scan the QR code with **Expo Go** (use a physical phone: the camera needs one).
3. First launch asks for a study code. Make one with the helper in `src/data.ts`: `makeCode("ABCDE")` returns `NGZ-ABCDEx` (x is the check character).

## Check the code
- `npm run typecheck` (expect no output)
- `npm run verify` runs 9 checks on the colour pipeline (expect `ALL PASSED`). Synthetic photographs only.

## Before real measurements
1. Print `03-card/rangi-card-v0.1.pdf` at 100 % on matte paper and cut out the grey circle.
2. Read every patch with the colorimeter and fill the measured template CSV.
3. `python3 scripts/import_measured.py card-measured.csv` writes `src/vision/cardMeasured.ts`.
4. Optional collection: set `ENDPOINT` in `src/data.ts` (sketch in the dissertation, Appendix E).

## Regenerate assets
- `python3 scripts/make_sounds.py` writes the 20 sounds in `assets/sounds`.
- `python3 scripts/make_icon.py` writes `icon.png`, `logo.png`, `icon-foreground.png`.

## Layout
`App.tsx` routes; `src/vision` colour pipeline (pure TypeScript); `src/screens`; `src/components`; `src/feedback.ts` haptics, sound, visuals; `src/data.ts` consent, records, upload queue; `test/` verification harness.
