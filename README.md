# OrthoVision 3D

An open-source, 100% client-side engineering graphics workbench designed for first-year engineering students.

> **Current Status:** **Milestone 1 Complete** (Project Scaffold & Core Contracts).  
> Interactive 3D rendering, watertight geometry builders, independent 2D projection sheets, and exports are scheduled for upcoming milestones.

## Design Goals & Accuracy Boundary

- **Deterministic Geometry from Confirmed Parameters:** Once you choose a supported shape family and confirm its dimensions, the 3D solid and orthographic projections are computed deterministically.
- **Honest Interpretation Scope:** OrthoVision 3D uses a guided workflow rather than claiming automatic 100% interpretation of arbitrary hand-drawn sketches.
- **2D Projections Independent of 3D:** Technical orthographic views (visible, dashed hidden edges, and centerlines) are generated directly from shape definitions, not WebGL triangle buffers.
- **First-Angle Projection Default:** Follows First-Angle projection by default, with Third-Angle projection available as an option.

## Supported MVP Shape Families

1. Stepped Block
2. Rectangular Block with Through-Hole
3. Inclined Wedge
4. L-Bracket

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
