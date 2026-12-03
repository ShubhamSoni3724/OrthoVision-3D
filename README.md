# OrthoVision 3D

An open-source, 100% client-side engineering graphics workbench designed for first-year engineering students.

> **Current Status:** **Milestone 2 Complete** — Four parametric shape geometry builders and the dimension validation suite are implemented (`mm`-normalized watertight mesh data).  
> **Not Yet Implemented:** The independent 2D projection engine (Milestone 3), interactive Three.js 3D viewer & image organizer (Milestone 4), and PNG/PDF/STL sheet exports & PWA setup (Milestone 5) are still upcoming.

## Implemented vs. Upcoming

- **Implemented (Milestones 1–2):**
  - Core TypeScript contracts (`DrawingSpec`, `ShapeDefinition`, `IndexedMeshData`) and persistent Zustand state.
  - Mobile-first 4-step workflow shell with First-Angle projection as default (Third-Angle optional).
  - Pure TypeScript geometry engine (`src/core/geometry/`) with millimetre (`mm`) normalization, parameter & wall-clearance validation, watertight mesh integrity checks, and unit tests for all four parametric shape families.
- **Not Yet Implemented (Milestones 3–5):**
  - Independent 2D orthographic projection engine (visible, hidden dashed, and centerlines) — *Milestone 3*.
  - Interactive 3D WebGL orbit/zoom viewer, guided drawing upload/crop organizer, and sample drawings — *Milestone 4*.
  - Unified 2D & combined 2D+3D sheets, PNG/PDF/STL exports, and offline PWA packaging — *Milestone 5*.

## Design Goals & Accuracy Boundary

- **Deterministic Geometry from Confirmed Parameters:** Once you choose a supported shape family and confirm its dimensions, the 3D solid (normalized in millimetres) is computed deterministically—and upcoming orthographic projections will derive from the same parameters.
- **Honest Interpretation Scope:** OrthoVision 3D uses a guided workflow rather than claiming automatic 100% interpretation of arbitrary hand-drawn sketches.
- **2D Projections Independent of 3D:** Technical orthographic views (visible, dashed hidden edges, and centerlines, planned for Milestone 3) are designed to be generated directly from shape definitions, not WebGL triangle buffers.
- **First-Angle Projection Default:** Follows First-Angle projection by default, with Third-Angle projection available as an option.

## Supported MVP Shape Families

1. **Stepped Block**
2. **Rectangular Block with Through-Hole** (`front-back`, `top-bottom`, `left-right`; the 3D triangle mesh uses a **64-segment polygonal approximation** for the bore, not a mathematically exact circular surface)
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
