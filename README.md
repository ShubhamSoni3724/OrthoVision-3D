# OrthoVision 3D

An open-source, 100% client-side engineering graphics workbench designed for first-year engineering students.

> **Current Status:** **Milestone 4 Complete** (Interactive 3D Viewer, Guided PNG/JPEG Drawing Input & Cropping Workflow, and Built-in Sample Engineering Drawings for all four shapes are implemented).  
> **Not Yet Implemented:** Unified 2D title-block & combined 2D+3D presentation sheets, PNG/PDF/STL exports, offline PWA packaging, and contributor docs (Milestone 5) are still upcoming.

## Implemented vs. Upcoming

- **Implemented (Milestones 1–4):**
  - Core TypeScript contracts (`DrawingSpec`, `ShapeDefinition`, `IndexedMeshData`, `ProjectionSheet2D`) and persistent Zustand state.
  - Mobile-first 4-step workflow shell with **First-Angle projection** as default and **Third-Angle** as an option.
  - Pure TypeScript geometry engine (`src/core/geometry/`) with millimetre (`mm`) normalization, parameter & wall-clearance validation, watertight mesh integrity checks, and unit tests for all four parametric shape families.
  - Independent analytical 2D projection engine (`src/core/projection/`) generating Front, Top, and Side views (visible, dashed hidden edges, centerlines, dimension annotations, and ISO projection symbols) directly from shape definitions with live SVG preview.
  - Interactive Three.js 3D viewer (`src/viewer/`) supporting orbit rotation, zoom, pan, camera presets (`Iso`, `Front`, `Top`, `Left/Right Side`), edge outlines, wireframe, and grid toggles synchronized with validated parameters.
  - Client-side guided drawing input (`src/core/image/`, `src/features/reference/`): PNG/JPEG upload validation, automatic downscaling, rotation, contrast/grayscale adjustment, drag-to-crop view assignment (`Front`, `Top`, `Side`), and reference thumbnails in Step 2.
  - Built-in First-Angle sample engineering drawings (`src/core/samples/`, `src/features/samples/`) for all four supported shapes with gallery previews and one-click loading of parameters, crops, 3D model, and 2D views.
- **Not Yet Implemented (Milestone 5):**
  - Unified 2D & combined 2D+3D sheets, PNG/PDF/STL exports, offline PWA packaging, and contributor documentation.

## Design Goals & Accuracy Boundary

- **Deterministic Geometry & Projections:** Once you choose a supported shape family and confirm its dimensions, the 3D solid and 2D orthographic projections (all normalized in millimetres) are computed deterministically.
- **Honest Interpretation Scope:** OrthoVision 3D uses a guided workflow rather than claiming automatic 100% interpretation of arbitrary hand-drawn sketches.
- **2D Projections Independent of 3D:** Technical orthographic views are computed analytically from shape definitions—never from 3D viewport screenshots or WebGL triangle buffers.
- **First-Angle Projection Default:** Follows First-Angle projection by default, with Third-Angle projection available as an option.

## Supported MVP Shape Families

1. **Stepped Block**
2. **Rectangular Block with Through-Hole** (`front-back`, `top-bottom`, `left-right`; the 3D triangle mesh uses a **64-segment polygonal approximation** for the bore, whereas analytical 2D views represent the circular view with a true circle primitive)
3. **Inclined Wedge** (sharp or flat-top)
4. **L-Bracket**

## Local Development

```bash
npm install
npm run dev
```

### Verification Commands

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

## License

[MIT](./LICENSE)
