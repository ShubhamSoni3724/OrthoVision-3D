# OrthoVision 3D — Project Status

**Last Updated:** 2026-12-04  
**Repository:** https://github.com/ShubhamSoni3724/OrthoVision-3D  
**Branch:** `main`  

---

## Current Milestone

**Milestone 4 — Interactive 3D Viewer & Drawing Input Workflow (In Progress — Stages 1 & 2 Complete)**  
Awaiting user review and approval of **Stage 2 (Guided Drawing Input Workflow)** before starting **Stage 3 (Sample Drawings)**.

---

## Completed Tasks

- **Milestone 1 (Complete):** Project scaffold, core contracts, Zustand store, ESLint isolation rules, and mobile-first 4-step shell.
- **Milestone 2 (Complete):** Millimetre normalization, 4-shape watertight mesh builders (64-segment polygonal through-hole approximation), `inspectMeshIntegrity`, validators, and 12 unit tests.
- **Milestone 3 (Complete):** Independent analytical 2D projection engine (`visible`, `hidden`, `centerline`, First-Angle default & Third-Angle option), SVG renderer/preview, overlap regression tests, and visual previews (`docs/previews/`).
- **Milestone 4 — Stage 1 (Complete):** Three.js interactive 3D viewport (`src/viewer/`) synchronized with validated shape parameters + 4 unit tests.
- **Milestone 4 — Stage 2 (Complete):**
  - Improved Front-camera outer-edge contrast safely (`polygonOffsetFactor: 3`, `polygonOffsetUnits: 8`, `#020617` edges in `ViewportController.ts`) without altering any model geometry.
  - Implemented pure TypeScript image validation (`validateImageFile`, `computeDownscaledDimensions`) and crop/rotation/contrast math (`src/core/image/`).
  - Extended `ReferenceDrawing` contract and Zustand `useProjectStore` with rotation (rotating crops cleanly), contrast, grayscale, view crop assignment, and `QuotaExceededError`-safe `localStorage` persistence.
  - Built client-side HTML5 Canvas image processing (`src/features/reference/imageProcessor.ts`), interactive drag-to-crop view organizer (`ReferenceDrawingPanel.tsx`), and Step 2 reference strip (`ReferenceStrip.tsx`).
  - Added 8 unit tests in `src/tests/milestone4-stage2-drawing-input.test.ts`.
  - Visually inspected invalid file rejection, PNG upload, rotation, contrast/grayscale, Front/Top/Side cropping, Step 2 reference strip, Front camera outer edges, and mobile (`390×844`) responsiveness in the live browser.

---

## Incomplete Tasks

- **Milestone 4 — Stage 3:** Built-in sample engineering drawings for all 4 supported shape families.
- **Milestone 5:** Unified 2D title-block sheet & combined 2D+3D presentation sheet, PNG/PDF/STL exports + export validity tests, offline PWA configuration, screenshots, and `CONTRIBUTING.md`.

---

## Files Modified / Created (Milestone 4 — Stage 2)

- Pure Image & Crop Core (`src/core/image/`):
  - `validation.ts`
  - `crop.ts`
  - `index.ts`
- Contracts & Store:
  - `src/core/types/project.ts`
  - `src/core/shapes/metadata.ts`
  - `src/store/useProjectStore.ts`
- Viewer Contrast Polish:
  - `src/viewer/ViewportController.ts`
- Reference Drawing UI (`src/features/reference/` & steps):
  - `imageProcessor.ts`
  - `ReferenceDrawingPanel.tsx`
  - `ReferenceStrip.tsx`
  - `src/features/shape/ShapeStep.tsx`
  - `src/features/dimensions/DimensionsStep.tsx`
- Tests & Docs:
  - `src/tests/milestone4-stage2-drawing-input.test.ts`
  - `docs/ARCHITECTURE.md`
  - `README.md`
  - `PROJECT_STATUS.md`

---

## Tests & Checks Already Passed

- `npm run typecheck` (`tsc -b --noEmit`) — Passed (`EXIT: 0`)
- `npm run lint` (`eslint .`) — Passed (`EXIT: 0`)
- `npm run test` (`vitest run`) — Passed (`5` files, `43` tests total: `7` in `milestone1`, `12` in `milestone2`, `12` in `milestone3`, `4` in `milestone4-stage1`, `8` in `milestone4-stage2`)
- `npm run build` (`tsc -b && vite build`) — Passed (`EXIT: 0`)

---

## Exact Next Steps

1. Wait for user review and approval of **Milestone 4 — Stage 2**.
2. Begin **Milestone 4 — Stage 3 (Sample Drawings)**:
   - Add built-in sample engineering drawings for all four supported shapes (`stepped-block`, `hole-block`, `inclined-wedge`, `l-bracket`).
   - Allow users to load any sample into the workflow (populating its reference drawing, crop regions, and matching parameters) and verify the generated 3D model and 2D projections.

---

## Known Bugs or Limitations

- Production JS bundle (`~860 kB` minified / `~232 kB` gzipped) triggers Vite's `>500 kB` chunk warning due to Three.js bundling (lazy-loading can be added in Milestone 5).
- Very large uploaded images stored as base64 in `localStorage` may exceed the ~5 MB browser storage quota on reload; `QuotaExceededError` is caught safely so the active session continues uninterrupted, though large images may not persist across page refreshes.
- Built-in sample drawings (`Stage 3`) and file exports (`Milestone 5`) are not yet implemented.
