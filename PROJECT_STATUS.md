# OrthoVision 3D — Project Status

**Last Updated:** 2026-12-04  
**Repository:** https://github.com/ShubhamSoni3724/OrthoVision-3D  
**Branch:** `main`  

---

## Current Milestone

**Milestone 4 — Interactive 3D Viewer & Drawing Input Workflow (In Progress — Stage 1 Complete)**  
Awaiting user review and approval of **Stage 1 (Interactive 3D Viewer)** before starting **Stage 2 (Drawing Input Workflow)**.

---

## Completed Tasks

- **Milestone 1 (Complete):** Project scaffold, core contracts, Zustand store, ESLint isolation rules, and mobile-first 4-step shell.
- **Milestone 2 (Complete):** Millimetre normalization, 4-shape watertight mesh builders (64-segment polygonal through-hole approximation), `inspectMeshIntegrity`, validators, and 12 unit tests.
- **Milestone 3 (Complete):** Independent analytical 2D projection engine (`visible`, `hidden`, `centerline`, First-Angle default & Third-Angle option), SVG renderer/preview, overlap regression tests, and visual previews (`docs/previews/`).
- **Milestone 4 — Stage 1 (Complete):**
  - Installed `three` and `@types/three` without React-reconciler wrapper bloat.
  - Implemented `src/viewer/meshAdapter.ts` converting `IndexedMeshData` (`mm`) to `THREE.BufferGeometry` and `EdgesGeometry` (25° threshold) plus scaled camera presets (`iso`, `front`, `top`, `side-left`, `side-right`).
  - Implemented `src/viewer/ViewportController.ts` managing Three.js `WebGLRenderer`, studio lighting, `OrbitControls` (orbit/zoom/pan), grid/axis helpers, `ResizeObserver`, and GPU disposal.
  - Implemented `src/viewer/ThreeViewport.tsx` and integrated it into `src/features/inspect/InspectStep.tsx` with camera preset buttons, `Edges` / `Wireframe` / `Grid` / `Reset` controls, and live validated geometry synchronization.
  - Added 4 unit tests in `src/tests/milestone4-stage1-viewer.test.ts`.
  - Visually inspected live WebGL renders across desktop and mobile (`390×844`) viewports and polished step scroll reset, axis placement, camera framing, and mobile caption placement.

---

## Incomplete Tasks

- **Milestone 4 — Stage 2:** Drawing input workflow (PNG/JPEG upload, preview, cropping, and Front/Top/Side reference view organization).
- **Milestone 4 — Stage 3:** Built-in sample engineering drawings for all 4 supported shape families.
- **Milestone 5:** Unified 2D title-block sheet & combined 2D+3D presentation sheet, PNG/PDF/STL exports + export validity tests, offline PWA configuration, screenshots, and `CONTRIBUTING.md`.

---

## Files Modified / Created (Milestone 4 — Stage 1)

- Dependencies: `package.json`, `package-lock.json` (`three`, `@types/three`)
- Viewer (`src/viewer/`):
  - `meshAdapter.ts`
  - `ViewportController.ts`
  - `ThreeViewport.tsx`
  - `index.ts`
- UI Integration:
  - `src/features/inspect/InspectStep.tsx`
  - `src/App.tsx`
- Tests & Docs:
  - `src/tests/milestone4-stage1-viewer.test.ts`
  - `docs/ARCHITECTURE.md`
  - `README.md`
  - `PROJECT_STATUS.md`

---

## Tests & Checks Already Passed

- `npm run typecheck` (`tsc -b --noEmit`) — Passed (`EXIT: 0`)
- `npm run lint` (`eslint .`) — Passed (`EXIT: 0`)
- `npm run test` (`vitest run`) — Passed (`4` files, `35` tests total: `7` in `milestone1`, `12` in `milestone2`, `12` in `milestone3`, `4` in `milestone4-stage1`)
- `npm run build` (`tsc -b && vite build`) — Passed (`EXIT: 0`)

---

## Exact Next Steps

1. Wait for user review and approval of **Milestone 4 — Stage 1**.
2. Begin **Milestone 4 — Stage 2 (Drawing Input Workflow)**:
   - Implement PNG/JPEG file upload, client-side downscaling, rotation/contrast cleanup, and Front/Top/Side crop region organizer.
   - Keep guided workflow honest (no claims of automatic interpretation of arbitrary sketches).

---

## Known Bugs or Limitations

- Production JS bundle (`~842 kB` minified / `~227 kB` gzipped) triggers Vite's >500 kB chunk warning because Three.js is currently bundled in the main chunk (code-splitting via `React.lazy` or `manualChunks` can be added in Milestone 5 if desired).
- Drawing image upload/cropping (`Stage 2`) and built-in sample drawings (`Stage 3`) are not yet implemented.
- Full drawing sheet formatting and PNG/PDF/STL exports are scheduled for Milestone 5.
