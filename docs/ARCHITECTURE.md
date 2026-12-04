# OrthoVision 3D Architecture

## Design Principles

1. **100% Client-Side Execution:** No backend server or paid external APIs are required.
2. **Strict Separation of Concerns (`src/core` vs `src/viewer` vs `src/features`):**
   - `src/core/` contains pure TypeScript types, shape metadata, geometry builders, validators, analytical 2D projection generators, and export serializers.
   - ESLint enforces that `src/core/**/*.ts` cannot import `react`, `three`, `src/viewer`, or `src/features`.
3. **2D Projections Independent of 3D Rendering:**
   - Orthographic views (visible edges, dashed hidden edges, and centerlines) are computed analytically from each shape's underlying geometry definitions—never extracted from Three.js triangle buffers or screenshots.
4. **Explicit Accuracy Boundary:**
   - **Guided Input:** Users select the shape family and confirm/edit dimensions (assisted by optional cropped reference views in Milestone 4).
   - **Deterministic Geometry & Projections:** Once parameters are confirmed, geometry and orthographic projections are computed deterministically.
5. **First-Angle Default:** `first-angle` projection is the default standard, with `third-angle` selectable as an option.

## Geometry Engine (`src/core/geometry/`)

- **`units.ts`:** Normalizes user inputs (`mm` or `cm`) into **millimetres (`mm`)** before validation and geometry generation.
- **`validators.ts`:** Enforces finite bounds (`1 mm` to `2000 mm`), minimum wall/step clearances (`>= 1 mm`), hole-to-edge clearances across all 3 hole axes, and non-blocking thin-wall warnings (`< 3 mm`).
- **`meshBuilder.ts`:** Pure TypeScript geometry primitives:
  - `extrudeProfileZ` uses ear-clipping triangulation for simple CCW 2D profiles (`SteppedBlock`, `InclinedWedge`, `LBracket`) extruded symmetrically in Z.
  - `buildBoxWithThroughHole` builds a watertight rectangular prism with a 4-corner-aligned annulus around a **64-segment polygonal approximation** of a through-hole along `front-back`, `top-bottom`, or `left-right` (not a mathematically exact circular surface in the 3D triangle mesh).
- **`meshCheck.ts`:** `inspectMeshIntegrity` verifies finite vertices, non-degenerate triangles, positive signed volume (outward CCW winding), and closed spatial 2-manifold edge pairing (`0` open boundary half-edges).
- **`shapes/*.ts` & `index.ts`:** Registers all 4 shapes under `SHAPE_DEFINITIONS` and exposes `buildValidatedShapeGeometry(shapeId, params, unit)`.

## Independent 2D Projection Engine (`src/core/projection/`)

- **`shapes/*.ts`:** Analytical Front, Top, and Side view projectors for all 4 MVP shapes, reusing the underlying XY profile coordinates and hole axis mappings in millimetres (`mm`):
  - Emits continuous `visible` edges, dashed `hidden` edges, dash-dot `centerline` axes, exact 2D `Circle2D` primitives for circular hole views, and dimension annotations.
  - Distinguishes **First-Angle (Left-Side View)** vs. **Third-Angle (Right-Side View)** visibility (e.g., stepped ledges and L-bracket inner corners hidden in Left-Side view and visible in Right-Side view).
- **`dedupe.ts`:** `normalizeAndDedupePrimitives` drops zero-length segments, merges overlapping collinear lines of the same style, and clips hidden segments wherever a collinear visible edge covers them.
- **`layout.ts`:** Computes aligned 2D view coordinates (`front.x === top.x`, `front.y === side.y`) for both First-Angle (default) and Third-Angle grids.
- **`svgRenderer.ts`:** Pure TypeScript standalone SVG generator with ISO 5456-2 First-Angle/Third-Angle projection symbols, alignment guides, and dimension annotations.

## Interactive 3D Viewer (`src/viewer/`)

- **`meshAdapter.ts`:** Converts pure TypeScript `IndexedMeshData` (`mm`) into Three.js `BufferGeometry` + `EdgesGeometry` (25° threshold so sharp corners and circular hole rims stay crisp while smooth 64-segment internal bore seams are suppressed), and computes scaled camera poses (`iso`, `front`, `top`, `side-left`, `side-right`).
- **`ViewportController.ts`:** Manages the Three.js `WebGLRenderer`, studio lighting, `OrbitControls` (orbit/zoom/pan), grid/axis helpers, `ResizeObserver`, and GPU resource disposal cleanly outside React.
- **`ThreeViewport.tsx`:** Responsive React canvas wrapper with camera preset buttons, `Edges` / `Wireframe` / `Grid` toggles, and WebGL error fallback.

## Built-in Sample Drawings (`src/core/samples/`)

- **`catalog.ts` & `index.ts`:** Provides 4 deterministic First-Angle engineering drawing samples (`Stepped Guide Block`, `Bored Mounting Block`, `Tapered Wedge Block`, `Structural L-Bracket`) generated from `generateProjectionSheet` and `renderProjectionSheetSvg` (`pixelScale: 6`) with computed `Front`, `Top`, and `Side` normalized crop boxes (`crops`) and verified `mm` parameters.
- **`SampleGalleryPanel.tsx`:** Displays live previews of all 4 samples and populates the workflow via `useProjectStore.loadSampleDrawing`.

## Current Milestone Status

- **Milestone 1 (Complete):** Project scaffold, core TypeScript contracts, 4-shape metadata catalog, Zustand store, ESLint architectural boundaries, and mobile-first 4-step shell.
- **Milestone 2 (Complete):** 4-shape parametric watertight geometry engine (`mm` normalized), validation rules, mesh integrity checker, live validation UI, and unit tests.
- **Milestone 3 (Complete):** Independent analytical 2D projection engine (visible, hidden, centerlines, First-Angle default & Third-Angle option), SVG preview, and coordinate-verified unit tests.
- **Milestone 4 (Complete — Stages 1, 2 & 3):**
  - *Stage 1 (Complete):* Three.js interactive 3D viewport (`src/viewer/`) synchronized with validated shape parameters.
  - *Stage 2 (Complete):* Client-side PNG/JPEG drawing input (`src/core/image/`, `src/features/reference/`), validation, downscaling, rotation, contrast/grayscale controls, and Front/Top/Side crop assignment.
  - *Stage 3 (Complete):* Built-in First-Angle sample engineering drawings (`src/core/samples/`) for all 4 shapes with gallery previews and one-click workflow loading.
- **Milestone 5 (Next):** Unified 2D & combined 2D+3D sheets, PNG/PDF/STL exports, PWA offline support, and contributor docs.
