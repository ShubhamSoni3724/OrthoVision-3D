# OrthoVision 3D — Project Status

**Last Updated:** 2026-12-04  
**Repository:** https://github.com/ShubhamSoni3724/OrthoVision-3D  
**Branch:** `main`  

---

## Current Milestone

**Milestone 4 — Interactive 3D Viewer & Drawing Input Workflow (Complete — Stages 1, 2 & 3)**  
Awaiting user review and approval of **Milestone 4 (Stage 3)** before beginning **Milestone 5 — Sheets, Exports, PWA & Open-Source Docs**.

---

## Completed Tasks

- **Milestone 1 (Complete):** Project scaffold, core contracts, Zustand store, ESLint isolation rules, and mobile-first 4-step shell.
- **Milestone 2 (Complete):** Millimetre normalization, 4-shape watertight mesh builders (64-segment polygonal through-hole approximation), `inspectMeshIntegrity`, validators, and 12 unit tests.
- **Milestone 3 (Complete):** Independent analytical 2D projection engine (`visible`, `hidden`, `centerline`, First-Angle default & Third-Angle option), SVG renderer/preview, overlap regression tests, and visual previews (`docs/previews/`).
- **Milestone 4 — Stage 1 (Complete):** Three.js interactive 3D viewport (`src/viewer/`) synchronized with validated shape parameters + 4 unit tests.
- **Milestone 4 — Stage 2 (Complete):** Client-side PNG/JPEG drawing input (`src/core/image/`, `src/features/reference/`), validation, downscaling, rotation, contrast/grayscale controls, drag-to-crop view assignment, Step 2 reference strip, Front edge contrast polish, and 8 unit tests.
- **Milestone 4 — Stage 3 (Complete):**
  - Added optional `pixelScale` attribute option to `renderProjectionSheetSvg` (`src/core/projection/svgRenderer.ts`) so standalone sample SVG data URLs decode at exact pixel sizes on HTML5 Canvas.
  - Built `src/core/samples/catalog.ts` and `index.ts` containing deterministic First-Angle `mm` sample drawings for all 4 MVP shapes (`Stepped Guide Block`, `Bored Mounting Block`, `Tapered Wedge Block`, `Structural L-Bracket`) with per-view padded `Front`, `Top`, and `Side` crop regions clearing all dimension labels and view titles without overlap.
  - Added `loadSampleDrawing` and `activeSampleId` tracking to `src/store/useProjectStore.ts`.
  - Built `src/features/samples/SampleGalleryPanel.tsx` and integrated it into `src/features/shape/ShapeStep.tsx` with live drawing thumbnails, `mm` summaries, confirmation banner, and direct step shortcuts.
  - Added 5 unit tests in `src/tests/milestone4-stage3-samples.test.ts` verifying all 4 samples, First-Angle crop coordinates, non-overlap & label clearance bounds, store loading, watertight 3D mesh generation, and analytical 2D projections.
  - Visually inspected all 4 samples across Sample Gallery, Reference Organizer, 3D Viewer, 2D Projections, and mobile (`390×844`) viewports with zero console errors.

---

## Incomplete Tasks

- **Milestone 5:** Unified 2D title-block sheet & combined 2D+3D presentation sheet, PNG/PDF/STL exports + export validity tests, offline PWA configuration, screenshots, and `CONTRIBUTING.md`.

---

## Files Modified / Created (Milestone 4 — Stage 3)

- Projection Renderer Update:
  - `src/core/projection/svgRenderer.ts` (`pixelScale` option)
- Sample Drawings Core (`src/core/samples/`):
  - `catalog.ts`
  - `index.ts`
- Store & UI:
  - `src/store/useProjectStore.ts`
  - `src/features/samples/SampleGalleryPanel.tsx`
  - `src/features/shape/ShapeStep.tsx`
- Tests & Docs:
  - `src/tests/milestone4-stage3-samples.test.ts`
  - `docs/ARCHITECTURE.md`
  - `docs/previews/sample_previews.md` (and 4 corrected sample PNG previews: `sample-stepped-block.png`, `sample-hole-block.png`, `sample-inclined-wedge.png`, `sample-l-bracket.png`)
  - `README.md`
  - `PROJECT_STATUS.md`

---

## Tests & Checks Already Passed

- `npm run typecheck` (`tsc -b --noEmit`) — Passed (`EXIT: 0`)
- `npm run lint` (`eslint .`) — Passed (`EXIT: 0`)
- `npm run test` (`vitest run`) — Passed (`6` files, `48` tests total: `7` in `milestone1`, `12` in `milestone2`, `12` in `milestone3`, `4` in `milestone4-stage1`, `8` in `milestone4-stage2`, `5` in `milestone4-stage3`)
- `npm run build` (`tsc -b && vite build`) — Passed (`EXIT: 0`)

---

## Exact Next Steps

1. Wait for user review and approval of **Milestone 4 — Stage 3**.
2. Begin **Milestone 5 — Sheets, Exports, PWA & Open-Source Docs**:
   - Build unified 2D drawing sheet (with student title block) and combined 2D+3D presentation sheet (embedding Three.js isometric render).
   - Implement PNG, vector PDF (`jspdf` + `svg2pdf.js`), and binary STL export modules + export validity unit tests.
   - Configure offline PWA support (`vite-plugin-pwa`), capture screenshots, and finalize `CONTRIBUTING.md` & `docs/ADDING_SHAPES.md`.

---

## Known Bugs or Limitations

- Production JS bundle (`~874 kB` minified / `~236 kB` gzipped) triggers Vite's `>500 kB` chunk warning due to Three.js bundling (lazy-loading can be added in Milestone 5).
- Built-in sample drawings use inline SVG data URLs derived from `renderProjectionSheetSvg` rather than scanned paper photographs; users can still upload real PNG/JPEG photos via `ReferenceDrawingPanel`.
- Very large uploaded user images stored as base64 in `localStorage` may exceed the ~5 MB browser quota across page refreshes (`QuotaExceededError` is handled gracefully in memory).
- Full engineering title blocks, combined 2D+3D sheets, PNG/PDF/STL exports, and PWA installation are scheduled for Milestone 5.
