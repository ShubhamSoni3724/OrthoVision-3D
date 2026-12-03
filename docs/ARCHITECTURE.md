# OrthoVision 3D Architecture

## Design Principles

1. **100% Client-Side Execution:** No backend server or paid external APIs are required.
2. **Strict Separation of Concerns (`src/core` vs `src/viewer` vs `src/features`):**
   - `src/core/` contains pure TypeScript types, shape metadata, geometry builders, validators, analytical 2D projection generators, and export serializers.
   - ESLint enforces that `src/core/**/*.ts` cannot import `react`, `three`, `src/viewer`, or `src/features`.
3. **2D Projections Independent of 3D Rendering:**
   - Orthographic views (visible edges, dashed hidden edges, and centerlines) are computed analytically from each shape's `ShapeDefinition` parameters—not extracted from Three.js triangle buffers.
   - This keeps engineering line weights and curved-hole centerlines exact and testable in Node without WebGL.
4. **Explicit Accuracy Boundary:**
   - **Guided Input:** Users select the shape family and confirm/edit dimensions (assisted by optional cropped reference views in a later milestone).
   - **Deterministic Geometry:** Once parameters are confirmed, geometry, projections, and STL/SVG/PDF outputs are computed deterministically.
5. **First-Angle Default:** `first-angle` projection is the default standard, with `third-angle` selectable as an option.

## Current Milestone Status

- **Milestone 1 (Complete):** Project scaffold, core TypeScript contracts (`geometry.ts`, `projection.ts`, `project.ts`), 4-shape metadata catalog, Zustand store, ESLint architectural boundaries, and mobile-first 4-step shell.
- **Milestone 2 (Next):** Parametric 3D mesh builders (`IndexedMeshData`), parameter/dimension validation, and geometry unit tests.
- **Milestone 3:** Analytical 2D projection engine (visible, hidden, centerlines) + unit tests.
- **Milestone 4:** Three.js 3D inspector + guided reference image crop organizer + built-in sample drawings.
- **Milestone 5:** Unified 2D & combined 2D+3D sheets, PNG/PDF/STL exports, PWA offline support, and contributor docs.
