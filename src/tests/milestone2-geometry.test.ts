import { describe, expect, it } from 'vitest';
import {
  buildValidatedShapeGeometry,
  hasBlockingErrors,
  inspectMeshIntegrity,
  MAX_DIMENSION_MM,
  SHAPE_DEFINITIONS,
} from '@/core/geometry';
import { SHAPE_CATALOG } from '@/core/shapes';
import type {
  HoleAxis,
  HoleBlockParams,
  InclinedWedgeParams,
  LBracketParams,
  ShapeId,
  SteppedBlockParams,
} from '@/core/types';

describe('Milestone 2 — Valid Geometry Construction & Watertightness', () => {
  it('builds watertight, valid meshes for default parameters of all 4 shape families', () => {
    for (const shapeId of Object.keys(SHAPE_DEFINITIONS) as ShapeId[]) {
      const defaults = SHAPE_CATALOG[shapeId].defaultParams;
      const result = buildValidatedShapeGeometry(shapeId, defaults as never, 'mm');

      expect(result.ok).toBe(true);
      if (!result.ok) continue;

      expect(hasBlockingErrors(result.issues)).toBe(false);

      const report = inspectMeshIntegrity(result.mesh);
      expect(report.isValid).toBe(true);
      expect(report.isWatertight).toBe(true);
      expect(report.openBoundaryEdges).toBe(0);
      expect(report.duplicateDirectedEdges).toBe(0);
      expect(report.degenerateTriangles).toBe(0);
      expect(report.signedVolume).toBeGreaterThan(0);

      expect(report.computedBoundingBox.width).toBeCloseTo(result.mesh.boundingBox.width, 3);
      expect(report.computedBoundingBox.height).toBeCloseTo(result.mesh.boundingBox.height, 3);
      expect(report.computedBoundingBox.depth).toBeCloseTo(result.mesh.boundingBox.depth, 3);
    }
  });

  it('computes exact analytical volume and bounding box for Stepped Block', () => {
    const params: SteppedBlockParams = {
      length: 90,
      height: 60,
      depth: 45,
      stepLength: 30,
      stepHeight: 25,
    };
    const result = buildValidatedShapeGeometry('stepped-block', params, 'mm');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const report = inspectMeshIntegrity(result.mesh);
    const expectedVolume = (90 * 60 - 30 * 25) * 45;
    expect(report.isWatertight).toBe(true);
    expect(report.signedVolume).toBeCloseTo(expectedVolume, 2);
    expect(report.computedBoundingBox).toEqual({ width: 90, height: 60, depth: 45 });
  });

  it('computes watertight Through-Hole Block across all 3 hole axes and off-center offsets', () => {
    const axes: HoleAxis[] = ['front-back', 'top-bottom', 'left-right'];

    for (const holeAxis of axes) {
      const params: HoleBlockParams = {
        length: 80,
        height: 50,
        depth: 40,
        holeDiameter: 16,
        holeOffsetX: 6,
        holeOffsetY: -4,
        holeAxis,
      };
      const result = buildValidatedShapeGeometry('hole-block', params, 'mm');
      expect(result.ok).toBe(true);
      if (!result.ok) continue;

      const report = inspectMeshIntegrity(result.mesh);
      expect(report.isValid).toBe(true);
      expect(report.isWatertight).toBe(true);
      expect(report.openBoundaryEdges).toBe(0);
      expect(report.computedBoundingBox.width).toBeCloseTo(80, 3);
      expect(report.computedBoundingBox.height).toBeCloseTo(50, 3);
      expect(report.computedBoundingBox.depth).toBeCloseTo(40, 3);

      const throughSpan =
        holeAxis === 'front-back' ? 40 : holeAxis === 'top-bottom' ? 50 : 80;
      const radius = 8;
      const expectedVolume = 80 * 50 * 40 - Math.PI * radius * radius * throughSpan;
      // 64-segment polygon bore approximates circle volume within 0.5%
      const relativeError = Math.abs(report.signedVolume - expectedVolume) / expectedVolume;
      expect(relativeError).toBeLessThan(0.005);
    }
  });

  it('computes exact analytical volume for both truncated and sharp Inclined Wedges', () => {
    const truncated: InclinedWedgeParams = {
      baseLength: 100,
      height: 50,
      depth: 30,
      topLength: 40,
    };
    const resTruncated = buildValidatedShapeGeometry('inclined-wedge', truncated, 'mm');
    expect(resTruncated.ok).toBe(true);
    if (resTruncated.ok) {
      const report = inspectMeshIntegrity(resTruncated.mesh);
      expect(report.isWatertight).toBe(true);
      expect(report.signedVolume).toBeCloseTo(0.5 * (100 + 40) * 50 * 30, 2);
    }

    const sharp: InclinedWedgeParams = {
      baseLength: 80,
      height: 40,
      depth: 25,
      topLength: 0,
    };
    const resSharp = buildValidatedShapeGeometry('inclined-wedge', sharp, 'mm');
    expect(resSharp.ok).toBe(true);
    if (resSharp.ok) {
      const report = inspectMeshIntegrity(resSharp.mesh);
      expect(report.isWatertight).toBe(true);
      expect(report.signedVolume).toBeCloseTo(0.5 * 80 * 40 * 25, 2);
    }
  });

  it('computes exact analytical volume and bounding box for L-Bracket', () => {
    const params: LBracketParams = {
      baseLength: 85,
      baseThickness: 15,
      uprightHeight: 65,
      uprightThickness: 20,
      depth: 40,
    };
    const result = buildValidatedShapeGeometry('l-bracket', params, 'mm');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const report = inspectMeshIntegrity(result.mesh);
    const expectedVolume = (85 * 15 + (65 - 15) * 20) * 40;
    expect(report.isWatertight).toBe(true);
    expect(report.signedVolume).toBeCloseTo(expectedVolume, 2);
    expect(report.computedBoundingBox).toEqual({ width: 85, height: 65, depth: 40 });
  });
});

describe('Milestone 2 — Unit Normalization (mm Consistency)', () => {
  it('converts cm inputs to millimetres before mesh generation', () => {
    const paramsInCm: SteppedBlockParams = {
      length: 8,
      height: 5,
      depth: 4,
      stepLength: 3.5,
      stepHeight: 2,
    };
    const fromCm = buildValidatedShapeGeometry('stepped-block', paramsInCm, 'cm');
    const fromMm = buildValidatedShapeGeometry(
      'stepped-block',
      { length: 80, height: 50, depth: 40, stepLength: 35, stepHeight: 20 },
      'mm',
    );

    expect(fromCm.ok).toBe(true);
    expect(fromMm.ok).toBe(true);
    if (!fromCm.ok || !fromMm.ok) return;

    expect(fromCm.mesh.boundingBox).toEqual({ width: 80, height: 50, depth: 40 });
    expect(inspectMeshIntegrity(fromCm.mesh).signedVolume).toBeCloseTo(
      inspectMeshIntegrity(fromMm.mesh).signedVolume,
      2,
    );
  });
});

describe('Milestone 2 — Dimension Validation & Edge Cases', () => {
  it('rejects non-finite, zero, negative, and oversized dimensions', () => {
    const badCases: SteppedBlockParams[] = [
      { length: NaN, height: 50, depth: 40, stepLength: 20, stepHeight: 20 },
      { length: 80, height: 0, depth: 40, stepLength: 20, stepHeight: 20 },
      { length: 80, height: 50, depth: -10, stepLength: 20, stepHeight: 20 },
      {
        length: MAX_DIMENSION_MM + 1,
        height: 50,
        depth: 40,
        stepLength: 20,
        stepHeight: 20,
      },
    ];

    for (const bad of badCases) {
      const result = buildValidatedShapeGeometry('stepped-block', bad, 'mm');
      expect(result.ok).toBe(false);
      expect(hasBlockingErrors(result.issues)).toBe(true);
      expect(() => SHAPE_DEFINITIONS['stepped-block'].buildMesh(bad)).toThrow();
    }
  });

  it('rejects Stepped Block cuts that eliminate the tall section or base', () => {
    const tooLong = buildValidatedShapeGeometry(
      'stepped-block',
      { length: 50, height: 40, depth: 30, stepLength: 50, stepHeight: 15 },
      'mm',
    );
    expect(tooLong.ok).toBe(false);
    expect(tooLong.issues.some((i) => i.code === 'STEP_EXCEEDS_LENGTH')).toBe(true);

    const tooDeep = buildValidatedShapeGeometry(
      'stepped-block',
      { length: 50, height: 40, depth: 30, stepLength: 20, stepHeight: 39.5 },
      'mm',
    );
    expect(tooDeep.ok).toBe(false);
    expect(tooDeep.issues.some((i) => i.code === 'STEP_EXCEEDS_HEIGHT')).toBe(true);
  });

  it('rejects Through-Hole configurations that breach face edges and warns on thin walls', () => {
    // Hole breaches top/bottom wall on front-back face (height=40 -> half=20; r=15 + offset=6 = 21 > 19)
    const breached = buildValidatedShapeGeometry(
      'hole-block',
      {
        length: 80,
        height: 40,
        depth: 30,
        holeDiameter: 30,
        holeOffsetX: 0,
        holeOffsetY: 6,
        holeAxis: 'front-back',
      },
      'mm',
    );
    expect(breached.ok).toBe(false);
    expect(breached.issues.some((i) => i.code === 'HOLE_BREACHES_HEIGHT')).toBe(true);

    // Thin wall (clearance = 2 mm, between 1 mm min and 3 mm warning threshold) still builds validly
    const thinWall = buildValidatedShapeGeometry(
      'hole-block',
      {
        length: 80,
        height: 40,
        depth: 30,
        holeDiameter: 36,
        holeOffsetX: 0,
        holeOffsetY: 0,
        holeAxis: 'front-back',
      },
      'mm',
    );
    expect(thinWall.ok).toBe(true);
    expect(thinWall.issues.some((i) => i.severity === 'warning' && i.code === 'THIN_WALL_V')).toBe(
      true,
    );
    if (thinWall.ok) {
      expect(inspectMeshIntegrity(thinWall.mesh).isWatertight).toBe(true);
    }
  });

  it('rejects Inclined Wedge when topLength >= baseLength or topLength < 0', () => {
    const flatBox = buildValidatedShapeGeometry(
      'inclined-wedge',
      { baseLength: 60, height: 30, depth: 20, topLength: 60 },
      'mm',
    );
    expect(flatBox.ok).toBe(false);
    expect(flatBox.issues.some((i) => i.code === 'TOP_EXCEEDS_BASE')).toBe(true);

    const negativeTop = buildValidatedShapeGeometry(
      'inclined-wedge',
      { baseLength: 60, height: 30, depth: 20, topLength: -1 },
      'mm',
    );
    expect(negativeTop.ok).toBe(false);
  });

  it('rejects L-Bracket when baseThickness or uprightThickness leaves less than 1 mm leg', () => {
    const thickBase = buildValidatedShapeGeometry(
      'l-bracket',
      {
        baseLength: 80,
        baseThickness: 50,
        uprightHeight: 50,
        uprightThickness: 20,
        depth: 30,
      },
      'mm',
    );
    expect(thickBase.ok).toBe(false);
    expect(thickBase.issues.some((i) => i.code === 'BASE_THICKNESS_TOO_LARGE')).toBe(true);

    const thickUpright = buildValidatedShapeGeometry(
      'l-bracket',
      {
        baseLength: 40,
        baseThickness: 10,
        uprightHeight: 50,
        uprightThickness: 39.5,
        depth: 30,
      },
      'mm',
    );
    expect(thickUpright.ok).toBe(false);
    expect(thickUpright.issues.some((i) => i.code === 'UPRIGHT_THICKNESS_TOO_LARGE')).toBe(true);
  });

  it('accepts minimum valid 1 mm clearance boundary cases and produces watertight meshes', () => {
    const minStep = buildValidatedShapeGeometry(
      'stepped-block',
      { length: 20, height: 20, depth: 10, stepLength: 19, stepHeight: 19 },
      'mm',
    );
    expect(minStep.ok).toBe(true);
    if (minStep.ok) {
      expect(inspectMeshIntegrity(minStep.mesh).isWatertight).toBe(true);
    }

    const minL = buildValidatedShapeGeometry(
      'l-bracket',
      {
        baseLength: 10,
        baseThickness: 9,
        uprightHeight: 10,
        uprightThickness: 9,
        depth: 5,
      },
      'mm',
    );
    expect(minL.ok).toBe(true);
    if (minL.ok) {
      expect(inspectMeshIntegrity(minL.mesh).isWatertight).toBe(true);
    }
  });
});
