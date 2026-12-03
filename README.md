# OrthoVision 3D

An open-source, 100% client-side engineering graphics workbench designed for first-year engineering students.

> **Current Status:** **Milestone 2 Complete** (4-Shape Geometry Engine & Validation Suite).  
> Independent 2D projection sheets, interactive 3D WebGL viewport, image organizer, and exports are scheduled for Milestones 3–5.

## Design Goals & Accuracy Boundary

- **Deterministic Geometry from Confirmed Parameters:** Once you choose a supported shape family and confirm its dimensions, the 3D solid (normalized in millimetres) and upcoming orthographic projections are computed deterministically.
- **Honest Interpretation Scope:** OrthoVision 3D uses a guided workflow rather than claiming automatic 100% interpretation of arbitrary hand-drawn sketches.
- **2D Projections Independent of 3D:** Technical orthographic views (visible, dashed hidden edges, and centerlines) are generated directly from shape definitions, not WebGL triangle buffers.
- **First-Angle Projection Default:** Follows First-Angle projection by default, with Third-Angle projection available as an option.

## Supported MVP Shape Families

1. Stepped Block
2. Rectangular Block with Through-Hole (`front-back`, `top-bottom`, `left-right`; 3D mesh uses a 64-segment polygonal bore approximation)
3. Inclined Wedge (sharp or flat-top)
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
