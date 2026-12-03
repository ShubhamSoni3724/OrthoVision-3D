# OrthoVision 3D Architecture

## Design Principles

1. **100% Client-Side Execution:** No backend server or paid external APIs are required.
2. **Strict Separation of Concerns (`src/core` vs `src/viewer` vs `src/features`):**
   - `src/core/` contains pure TypeScript types, shape metadata, geometry builders, validators, analytical 2D projection generators, and export serializers.
   - ESLint enforces that `src/core/**/*.ts` cannot import `react`, `three`, `src/viewer`, or `src/features`.
3. **2D Projections Independent of 3D Rendering:**
   - Orthographic views (visible edges, dashed hidden edges, and centerlines) will be computed analytically from each shape's underlying geometry definitions—not extracted from Three.js triangle buffers.
4. **Explicit Accuracy Boundary:**
   - **Guided Input:** Users select the shape family and confirm/edit dimensions (assisted by optional cropped reference views in a later milestone).
   - **Deterministic Geometry:** Once parameters are confirmed, geometry, projections, and STL/SVG/PDF outputs are computed deterministically.
5. **First-Angle Default:** `first-angle` projection is the default standard, with `third-angle` selectable as an option.

## Geometry Engine (`src/core/geometry/`)

- **`units.ts`:** Normalizes user inputs (`mm` or `cm`) into **millimetres (`mm`)** before validation and geometry generation.
- **`validators.ts`:** Enforces finite bounds (`1 mm` to `2000 mm`), minimum wall/step clearances (`>= 1 mm`), hole-to-edge clearances across all 3 hole axes, and non-blocking thin-wall warnings (`< 3 mm`).
- **`meshBuilder.ts`:** Pure TypeScript geometry primitives:
  - `extrudeProfileZ` uses ear-clipping triangulation for simple CCW 2D profiles (`SteppedBlock`, `InclinedWedge`, `LBracket`) extruded symmetrically in Z.
  - `buildBoxWithThroughHole` builds a watertight rectangular prism with a 4-corner-aligned annulus around a **64-segment polygonal approximation** of a through-hole along `front-back`, `top-bottom`, or `left-right` (not a mathematically exact circular surface in the 3D triangle mesh).
- **`meshCheck.ts`:** `inspectMeshIntegrity` verifies finite vertices, non-degenerate triangles, positive signed volume (outward CCW winding), and closed spatial 2-manifold edge pairing (`0` open boundary half-edges).
- **`shapes/*.ts` & `index.ts`:** Registers all 4 shapes under `SHAPE_DEFINITIONS` and exposes `buildValidatedShapeGeometry(shapeId, params, unit)`.

## Current Milestone Status

- **Milestone 1 (Complete):** Project scaffold, core TypeScript contracts, 4-shape metadata catalog, Zustand store, ESLint architectural boundaries, and mobile-first 4-step shell.
- **Milestone 2 (Complete):** 4-shape parametric watertight geometry engine (`mm` normalized), validation rules, mesh integrity checker, live validation UI, and unit tests.
- **Milestone 3 (Next):** Independent analytical 2D projection engine (visible, hidden, centerlines) + unit tests.
- **Milestone 4:** Three.js interactive 3D inspector + guided reference image crop organizer + built-in sample drawings.
- **Milestone 5:** Unified 2D & combined 2D+3D sheets, PNG/PDF/STL exports, PWA offline support, and contributor docs.
