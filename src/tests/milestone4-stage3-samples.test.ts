import { describe, expect, it, beforeEach } from 'vitest';
import { buildValidatedShapeGeometry, inspectMeshIntegrity } from '@/core/geometry';
import { computeSvgSheetMetrics, generateProjectionSheet } from '@/core/projection';
import { getSampleDrawingById, SAMPLE_DRAWINGS } from '@/core/samples';
import type { ReferenceCropBox } from '@/core/types';
import { useProjectStore } from '@/store/useProjectStore';

function boxesOverlap(a: ReferenceCropBox, b: ReferenceCropBox): boolean {
  const noHorizontalOverlap = a.x + a.width <= b.x || b.x + b.width <= a.x;
  const noVerticalOverlap = a.y + a.height <= b.y || b.y + b.height <= a.y;
  return !(noHorizontalOverlap || noVerticalOverlap);
}

describe('Milestone 4 Stage 3 — Built-in Sample Drawings Catalog', () => {
  it('provides one First-Angle mm sample drawing for each of the 4 MVP shape families', () => {
    const shapeIds = SAMPLE_DRAWINGS.map((s) => s.shapeId);
    expect(shapeIds).toEqual(['stepped-block', 'hole-block', 'inclined-wedge', 'l-bracket']);

    for (const sample of SAMPLE_DRAWINGS) {
      expect(sample.unit).toBe('mm');
      expect(sample.projectionStandard).toBe('first-angle');
      expect(sample.dataUrl.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true);

      const decodedSvg = decodeURIComponent(
        sample.dataUrl.slice('data:image/svg+xml;charset=utf-8,'.length),
      );
      expect(decodedSvg).toContain(`width="${sample.width}" height="${sample.height}"`);
      expect(decodedSvg).toContain('data-view="front"');
      expect(decodedSvg).toContain('data-view="top"');
      expect(decodedSvg).toContain('data-view="side"');
      expect(decodedSvg).toContain('data-projection-symbol="first-angle"');
      expect(decodedSvg).toContain(' mm</text>');
    }
  });

  it('positions First-Angle sample crop regions cleanly around views, dimensions, and titles without overlap', () => {
    for (const sample of SAMPLE_DRAWINGS) {
      const { front, top, side } = sample.crops;

      for (const box of [front, top, side]) {
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.y).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(1);
        expect(box.y + box.height).toBeLessThanOrEqual(1);
      }

      // First-Angle arrangement: Front above Top, Left-Side to the right of Front
      expect(front.y).toBeLessThan(top.y);
      expect(side.y).toBeLessThan(top.y);
      expect(front.x).toBeLessThan(side.x);

      // Zero pairwise overlap between Front, Top, and Side crop boxes
      expect(boxesOverlap(front, top)).toBe(false);
      expect(boxesOverlap(front, side)).toBe(false);
      expect(boxesOverlap(top, side)).toBe(false);

      // Verify mm-level clearance around outer dimension labels and view titles
      const proj = generateProjectionSheet(sample.shapeId, sample.params as never, {
        unit: sample.unit,
        standard: sample.projectionStandard,
      });
      expect(proj.ok).toBe(true);
      if (!proj.ok) continue;

      const metrics = computeSvgSheetMetrics(proj.sheet, proj.layout, true);

      for (const placement of proj.layout.placements) {
        const view = proj.sheet.views[placement.view];
        const crop = sample.crops[placement.view];

        const cropLeftMm = crop.x * metrics.svgWidth;
        const cropRightMm = (crop.x + crop.width) * metrics.svgWidth;
        const cropTopMm = crop.y * metrics.svgHeight;
        const cropBottomMm = (crop.y + crop.height) * metrics.svgHeight;

        // Encloses view geometry + title baseline (viewHeight + 21) with >= 3 mm bottom margin
        expect(cropLeftMm).toBeLessThan(placement.x - 5);
        expect(cropRightMm).toBeGreaterThan(placement.x + view.width + 5);
        expect(cropTopMm).toBeLessThan(placement.y - 5);
        expect(cropBottomMm).toBeGreaterThanOrEqual(
          placement.y + view.height + metrics.titleOffsetY + 3,
        );

        // Verify clearance beyond every dimension annotation in this view
        for (const dim of view.dimensions) {
          const isHoriz = Math.abs(dim.start.y - dim.end.y) < 1e-4;
          if (isHoriz) {
            const dimSvgY = placement.y + (view.height - dim.start.y) - dim.offset;
            if (dim.offset > 0) {
              // Top dimension text extends ~4.9 mm above dimension line
              expect(cropTopMm).toBeLessThanOrEqual(dimSvgY - 6);
            } else {
              // Bottom dimension text sits ~3.8 mm below dimension line
              expect(cropBottomMm).toBeGreaterThan(dimSvgY + 5);
            }
          } else {
            const dimSvgX = placement.x + dim.start.x + dim.offset;
            // Side dimension text extends ~12 mm past the dimension line
            if (dim.offset < 0) {
              expect(cropLeftMm).toBeLessThanOrEqual(dimSvgX - 14);
            } else {
              expect(cropRightMm).toBeGreaterThanOrEqual(dimSvgX + 13.5);
            }
          }
        }
      }
    }
  });

  it('throws a clear error when requesting an unknown sample id', () => {
    expect(() => getSampleDrawingById('unknown-sample' as never)).toThrow();
  });
});

describe('Milestone 4 Stage 3 — Sample Loading, 3D Geometry & 2D Projections', () => {
  beforeEach(() => {
    useProjectStore.getState().resetProject();
  });

  it('loads each sample into store and produces matching watertight 3D mesh and 2D analytical views', () => {
    for (const sample of SAMPLE_DRAWINGS) {
      useProjectStore.getState().loadSampleDrawing(sample.id);

      const state = useProjectStore.getState();
      const { spec } = state;

      expect(state.activeSampleId).toBe(sample.id);
      expect(spec.shapeId).toBe(sample.shapeId);
      expect(spec.unit).toBe('mm');
      expect(spec.projectionStandard).toBe('first-angle');
      expect(spec.parametersConfirmed).toBe(true);
      expect(spec.paramsByShape[sample.shapeId]).toEqual(sample.params);
      expect(spec.referenceDrawing.dataUrl).toBe(sample.dataUrl);
      expect(spec.referenceDrawing.crops.front).toEqual(sample.crops.front);
      expect(spec.referenceDrawing.crops.top).toEqual(sample.crops.top);
      expect(spec.referenceDrawing.crops.side).toEqual(sample.crops.side);

      // Verify 3D geometry engine output from loaded spec
      const geomRes = buildValidatedShapeGeometry(
        spec.shapeId,
        spec.paramsByShape[spec.shapeId],
        spec.unit,
      );
      expect(geomRes.ok).toBe(true);
      if (!geomRes.ok) continue;

      const integrity = inspectMeshIntegrity(geomRes.mesh);
      expect(integrity.isValid).toBe(true);
      expect(integrity.isWatertight).toBe(true);

      // Verify independent 2D analytical projection output from loaded spec
      const projRes = generateProjectionSheet(
        spec.shapeId,
        spec.paramsByShape[spec.shapeId],
        { unit: spec.unit, standard: spec.projectionStandard },
      );
      expect(projRes.ok).toBe(true);
      if (!projRes.ok) continue;

      expect(projRes.sheet.standard).toBe('first-angle');
      expect(projRes.sheet.views.front.width).toBeCloseTo(integrity.computedBoundingBox.width, 3);
      expect(projRes.sheet.views.front.height).toBeCloseTo(integrity.computedBoundingBox.height, 3);
      expect(projRes.sheet.views.top.height).toBeCloseTo(integrity.computedBoundingBox.depth, 3);
    }
  });

  it('clears activeSampleId and confirmation flag if user edits a loaded sample dimension', () => {
    useProjectStore.getState().loadSampleDrawing('sample-l-bracket');
    expect(useProjectStore.getState().activeSampleId).toBe('sample-l-bracket');
    expect(useProjectStore.getState().spec.parametersConfirmed).toBe(true);

    useProjectStore.getState().updateShapeParam('l-bracket', 'baseLength', 95);
    expect(useProjectStore.getState().activeSampleId).toBeNull();
    expect(useProjectStore.getState().spec.parametersConfirmed).toBe(false);
    // Keeps reference drawing available for user inspection
    expect(useProjectStore.getState().spec.referenceDrawing.dataUrl).not.toBeNull();
  });
});
