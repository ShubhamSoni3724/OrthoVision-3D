import { describe, expect, it } from 'vitest';
import {
  generateProjectionSheet,
  normalizeAndDedupePrimitives,
  renderProjectionSheetSvg,
} from '@/core/projection';
import { SHAPE_CATALOG } from '@/core/shapes';
import type {
  Circle2D,
  Line2D,
  LineStyle,
  ProjectionPrimitive,
  ProjectionStandard,
  ShapeId,
} from '@/core/types';

function linesByStyle(primitives: readonly ProjectionPrimitive[], style: LineStyle): Line2D[] {
  return primitives.filter(
    (p): p is Line2D => p.kind === 'line' && p.style === style,
  );
}

function circlesByStyle(primitives: readonly ProjectionPrimitive[], style: LineStyle): Circle2D[] {
  return primitives.filter(
    (p): p is Circle2D => p.kind === 'circle' && p.style === style,
  );
}

function hasLine(
  lines: readonly Line2D[],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): boolean {
  const eps = 1e-4;
  return lines.some(
    (l) =>
      (Math.abs(l.start.x - x1) < eps &&
        Math.abs(l.start.y - y1) < eps &&
        Math.abs(l.end.x - x2) < eps &&
        Math.abs(l.end.y - y2) < eps) ||
      (Math.abs(l.start.x - x2) < eps &&
        Math.abs(l.start.y - y2) < eps &&
        Math.abs(l.end.x - x1) < eps &&
        Math.abs(l.end.y - y1) < eps),
  );
}

describe('Milestone 3 — Stepped Block Analytical Projections', () => {
  const params = {
    length: 80,
    height: 50,
    depth: 40,
    stepLength: 30,
    stepHeight: 20,
  };

  it('produces exact coordinates for Front, Top, and Side views in First-Angle (default)', () => {
    const res = generateProjectionSheet('stepped-block', params);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.sheet.standard).toBe('first-angle');
    expect(res.sheet.unit).toBe('mm');

    // Front View: 80 x 50, step cut on top-right (x: 50..80, y: 30..50)
    const front = res.sheet.views.front;
    expect(front.width).toBe(80);
    expect(front.height).toBe(50);
    const frontVis = linesByStyle(front.primitives, 'visible');
    expect(frontVis).toHaveLength(6);
    expect(hasLine(frontVis, 0, 0, 80, 0)).toBe(true);
    expect(hasLine(frontVis, 80, 0, 80, 30)).toBe(true);
    expect(hasLine(frontVis, 50, 30, 80, 30)).toBe(true);
    expect(hasLine(frontVis, 50, 30, 50, 50)).toBe(true);
    expect(hasLine(frontVis, 0, 50, 50, 50)).toBe(true);
    expect(hasLine(frontVis, 0, 0, 0, 50)).toBe(true);
    expect(linesByStyle(front.primitives, 'hidden')).toHaveLength(0);

    // Top View: 80 x 40 with visible step edge at x = 50
    const top = res.sheet.views.top;
    expect(top.width).toBe(80);
    expect(top.height).toBe(40);
    const topVis = linesByStyle(top.primitives, 'visible');
    expect(topVis).toHaveLength(5);
    expect(hasLine(topVis, 50, 0, 50, 40)).toBe(true);

    // First-Angle Left-Side View: step ledge at y = 30 is hidden behind tall left wall
    const side = res.sheet.views.side;
    expect(side.label).toBe('Left-Side View');
    expect(side.width).toBe(40);
    expect(side.height).toBe(50);
    expect(linesByStyle(side.primitives, 'visible')).toHaveLength(4);
    const sideHidden = linesByStyle(side.primitives, 'hidden');
    expect(sideHidden).toHaveLength(1);
    expect(hasLine(sideHidden, 0, 30, 40, 30)).toBe(true);
  });

  it('classifies the Stepped Block step ledge as visible in Third-Angle Right-Side View', () => {
    const res = generateProjectionSheet('stepped-block', params, { standard: 'third-angle' });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const side = res.sheet.views.side;
    expect(side.label).toBe('Right-Side View');
    const sideVis = linesByStyle(side.primitives, 'visible');
    expect(sideVis).toHaveLength(5);
    expect(hasLine(sideVis, 0, 30, 40, 30)).toBe(true);
    expect(linesByStyle(side.primitives, 'hidden')).toHaveLength(0);
  });
});

describe('Milestone 3 — Through-Hole Block Analytical Projections', () => {
  it('generates exact circle, hidden bore lines, and centerlines for front-back hole', () => {
    const res = generateProjectionSheet('hole-block', {
      length: 80,
      height: 50,
      depth: 40,
      holeDiameter: 20,
      holeOffsetX: 10,
      holeOffsetY: -5,
      holeAxis: 'front-back',
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    // Front View: circle centered at (50, 20), r = 10, overshoot = 2.5
    const front = res.sheet.views.front;
    const frontCircles = circlesByStyle(front.primitives, 'visible');
    expect(frontCircles).toEqual([{ kind: 'circle', style: 'visible', center: { x: 50, y: 20 }, radius: 10 }]);
    const frontCenters = linesByStyle(front.primitives, 'centerline');
    expect(frontCenters).toHaveLength(2);
    expect(hasLine(frontCenters, 37.5, 20, 62.5, 20)).toBe(true);
    expect(hasLine(frontCenters, 50, 7.5, 50, 32.5)).toBe(true);

    // Top View: vertical hidden lines at x = 40 and x = 60, centerline at x = 50
    const top = res.sheet.views.top;
    const topHidden = linesByStyle(top.primitives, 'hidden');
    expect(topHidden).toHaveLength(2);
    expect(hasLine(topHidden, 40, 0, 40, 40)).toBe(true);
    expect(hasLine(topHidden, 60, 0, 60, 40)).toBe(true);
    const topCenters = linesByStyle(top.primitives, 'centerline');
    expect(hasLine(topCenters, 50, -2.5, 50, 42.5)).toBe(true);

    // Side View: horizontal hidden lines at y = 10 and y = 30, centerline at y = 20
    const side = res.sheet.views.side;
    const sideHidden = linesByStyle(side.primitives, 'hidden');
    expect(sideHidden).toHaveLength(2);
    expect(hasLine(sideHidden, 0, 10, 40, 10)).toBe(true);
    expect(hasLine(sideHidden, 0, 30, 40, 30)).toBe(true);
    const sideCenters = linesByStyle(side.primitives, 'centerline');
    expect(hasLine(sideCenters, -2.5, 20, 42.5, 20)).toBe(true);
  });

  it('mirrors Side View hole offset properly between First-Angle and Third-Angle for top-bottom axis', () => {
    const params = {
      length: 80,
      height: 50,
      depth: 40,
      holeDiameter: 16,
      holeOffsetX: 6,
      holeOffsetY: 5,
      holeAxis: 'top-bottom' as const,
    };

    const first = generateProjectionSheet('hole-block', params, { standard: 'first-angle' });
    const third = generateProjectionSheet('hole-block', params, { standard: 'third-angle' });
    expect(first.ok && third.ok).toBe(true);
    if (!first.ok || !third.ok) return;

    // Top view circle at x = 40+6 = 46, y = 20-5 = 15 (same in both standards)
    expect(circlesByStyle(first.sheet.views.top.primitives, 'visible')[0].center).toEqual({
      x: 46,
      y: 15,
    });
    expect(circlesByStyle(third.sheet.views.top.primitives, 'visible')[0].center).toEqual({
      x: 46,
      y: 15,
    });

    // Side view: First-Angle (+Z right -> x = 20+5 = 25); Third-Angle (+Z left -> x = 20-5 = 15)
    const firstSideHidden = linesByStyle(first.sheet.views.side.primitives, 'hidden');
    expect(hasLine(firstSideHidden, 17, 0, 17, 50)).toBe(true);
    expect(hasLine(firstSideHidden, 33, 0, 33, 50)).toBe(true);

    const thirdSideHidden = linesByStyle(third.sheet.views.side.primitives, 'hidden');
    expect(hasLine(thirdSideHidden, 7, 0, 7, 50)).toBe(true);
    expect(hasLine(thirdSideHidden, 23, 0, 23, 50)).toBe(true);
  });

  it('projects circular Side View and hidden Front/Top lines for left-right axis', () => {
    const res = generateProjectionSheet('hole-block', {
      length: 80,
      height: 50,
      depth: 40,
      holeDiameter: 16,
      holeOffsetX: 6,
      holeOffsetY: -4,
      holeAxis: 'left-right',
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    // First-Angle Side View: x = 20+6 = 26, y = 25-4 = 21, r = 8
    expect(circlesByStyle(res.sheet.views.side.primitives, 'visible')).toEqual([
      { kind: 'circle', style: 'visible', center: { x: 26, y: 21 }, radius: 8 },
    ]);

    // Front View: horizontal hidden at y = 13 and y = 29
    const frontHidden = linesByStyle(res.sheet.views.front.primitives, 'hidden');
    expect(hasLine(frontHidden, 0, 13, 80, 13)).toBe(true);
    expect(hasLine(frontHidden, 0, 29, 80, 29)).toBe(true);

    // Top View: horizontal hidden at y = (20-6) ± 8 => y = 6 and y = 22
    const topHidden = linesByStyle(res.sheet.views.top.primitives, 'hidden');
    expect(hasLine(topHidden, 0, 6, 80, 6)).toBe(true);
    expect(hasLine(topHidden, 0, 22, 80, 22)).toBe(true);
  });
});

describe('Milestone 3 — Inclined Wedge & L-Bracket Analytical Projections', () => {
  it('projects truncated and sharp Inclined Wedge without duplicate boundary lines', () => {
    const truncated = generateProjectionSheet('inclined-wedge', {
      baseLength: 80,
      height: 50,
      depth: 40,
      topLength: 25,
    });
    expect(truncated.ok).toBe(true);
    if (!truncated.ok) return;

    const frontVis = linesByStyle(truncated.sheet.views.front.primitives, 'visible');
    expect(frontVis).toHaveLength(4);
    expect(hasLine(frontVis, 25, 50, 80, 0)).toBe(true);

    const topVis = linesByStyle(truncated.sheet.views.top.primitives, 'visible');
    expect(topVis).toHaveLength(5);
    expect(hasLine(topVis, 25, 0, 25, 40)).toBe(true);

    const sharp = generateProjectionSheet('inclined-wedge', {
      baseLength: 80,
      height: 50,
      depth: 40,
      topLength: 0,
    });
    expect(sharp.ok).toBe(true);
    if (!sharp.ok) return;

    expect(linesByStyle(sharp.sheet.views.front.primitives, 'visible')).toHaveLength(3);
    // Sharp ridge at x = 0 coincides with left outer edge => only 4 lines in Top view
    expect(linesByStyle(sharp.sheet.views.top.primitives, 'visible')).toHaveLength(4);
  });

  it('projects L-Bracket with hidden base flange in First-Angle and visible in Third-Angle', () => {
    const params = {
      baseLength: 80,
      baseThickness: 18,
      uprightHeight: 60,
      uprightThickness: 20,
      depth: 45,
    };

    const first = generateProjectionSheet('l-bracket', params, { standard: 'first-angle' });
    const third = generateProjectionSheet('l-bracket', params, { standard: 'third-angle' });
    expect(first.ok && third.ok).toBe(true);
    if (!first.ok || !third.ok) return;

    const frontVis = linesByStyle(first.sheet.views.front.primitives, 'visible');
    expect(frontVis).toHaveLength(6);
    expect(hasLine(frontVis, 20, 18, 80, 18)).toBe(true);
    expect(hasLine(frontVis, 20, 18, 20, 60)).toBe(true);

    const topVis = linesByStyle(first.sheet.views.top.primitives, 'visible');
    expect(topVis).toHaveLength(5);
    expect(hasLine(topVis, 20, 0, 20, 45)).toBe(true);

    expect(hasLine(linesByStyle(first.sheet.views.side.primitives, 'hidden'), 0, 18, 45, 18)).toBe(
      true,
    );
    expect(hasLine(linesByStyle(third.sheet.views.side.primitives, 'visible'), 0, 18, 45, 18)).toBe(
      true,
    );
  });
});

describe('Milestone 3 — Overlapping Edge Resolution, Layout, Units & SVG Output', () => {
  it('merges collinear overlapping lines and clips hidden lines covered by visible edges', () => {
    const input: ProjectionPrimitive[] = [
      // Duplicate reversed & overlapping visible lines
      { kind: 'line', style: 'visible', start: { x: 0, y: 0 }, end: { x: 30, y: 0 } },
      { kind: 'line', style: 'visible', start: { x: 50, y: 0 }, end: { x: 20, y: 0 } },
      // Hidden line partially covered by visible [0..50] -> should leave only [50..70]
      { kind: 'line', style: 'hidden', start: { x: 10, y: 0 }, end: { x: 70, y: 0 } },
      // Zero-length line -> should be dropped
      { kind: 'line', style: 'visible', start: { x: 5, y: 5 }, end: { x: 5, y: 5 } },
    ];

    const resolved = normalizeAndDedupePrimitives(input);
    const vis = linesByStyle(resolved, 'visible');
    const hid = linesByStyle(resolved, 'hidden');

    expect(vis).toHaveLength(1);
    expect(hasLine(vis, 0, 0, 50, 0)).toBe(true);
    expect(hid).toHaveLength(1);
    expect(hasLine(hid, 50, 0, 70, 0)).toBe(true);
  });

  it('places views in exact aligned grid positions for First-Angle and Third-Angle', () => {
    const params = { length: 80, height: 50, depth: 40, stepLength: 30, stepHeight: 20 };

    const first = generateProjectionSheet('stepped-block', params, { standard: 'first-angle' });
    const third = generateProjectionSheet('stepped-block', params, { standard: 'third-angle' });
    expect(first.ok && third.ok).toBe(true);
    if (!first.ok || !third.ok) return;

    // First-Angle: Front (0,0), Side (1,0), Top (0,1)
    const f1 = first.sheet.placements.find((p) => p.view === 'front')!;
    const s1 = first.sheet.placements.find((p) => p.view === 'side')!;
    const t1 = first.sheet.placements.find((p) => p.view === 'top')!;
    expect([f1.gridCol, f1.gridRow]).toEqual([0, 0]);
    expect([s1.gridCol, s1.gridRow]).toEqual([1, 0]);
    expect([t1.gridCol, t1.gridRow]).toEqual([0, 1]);
    expect(f1.x).toBe(t1.x);
    expect(f1.y).toBe(s1.y);

    // Third-Angle: Top (0,0), Front (0,1), Side (1,1)
    const f3 = third.sheet.placements.find((p) => p.view === 'front')!;
    const s3 = third.sheet.placements.find((p) => p.view === 'side')!;
    const t3 = third.sheet.placements.find((p) => p.view === 'top')!;
    expect([t3.gridCol, t3.gridRow]).toEqual([0, 0]);
    expect([f3.gridCol, f3.gridRow]).toEqual([0, 1]);
    expect([s3.gridCol, s3.gridRow]).toEqual([1, 1]);
    expect(f3.x).toBe(t3.x);
    expect(f3.y).toBe(s3.y);

    // Cross-view dimensional consistency
    expect(first.sheet.views.front.width).toBe(first.sheet.views.top.width);
    expect(first.sheet.views.front.height).toBe(first.sheet.views.side.height);
    expect(first.sheet.views.top.height).toBe(first.sheet.views.side.width);
  });

  it('normalizes cm inputs to millimetres, rejects invalid inputs, and produces structured SVG', () => {
    const cmRes = generateProjectionSheet(
      'l-bracket',
      { baseLength: 8, baseThickness: 2, uprightHeight: 6, uprightThickness: 2, depth: 4 },
      { unit: 'cm', standard: 'first-angle' },
    );
    expect(cmRes.ok).toBe(true);
    if (!cmRes.ok) return;

    expect(cmRes.sheet.unit).toBe('mm');
    expect(cmRes.sheet.views.front.width).toBe(80);
    expect(cmRes.sheet.views.front.height).toBe(60);
    expect(cmRes.sheet.views.top.height).toBe(40);

    const svg = renderProjectionSheetSvg(cmRes.sheet, cmRes.layout);
    expect(svg).toContain('<svg ');
    expect(svg).toContain('data-view="front"');
    expect(svg).toContain('data-view="top"');
    expect(svg).toContain('data-view="side"');
    expect(svg).toContain('data-projection-symbol="first-angle"');

    const invalidRes = generateProjectionSheet('stepped-block', {
      length: 50,
      height: 40,
      depth: 30,
      stepLength: 55,
      stepHeight: 20,
    });
    expect(invalidRes.ok).toBe(false);
    expect(invalidRes.sheet).toBeNull();
  });
});

function parseSvgAttr(tag: string, name: string): string | null {
  const match = new RegExp(`${name}="([^"]*)"`).exec(tag);
  return match ? match[1] : null;
}

describe('Milestone 3 — SVG Spacing, Overlap & ViewBox Containment Regression Tests', () => {
  const standards: ProjectionStandard[] = ['first-angle', 'third-angle'];
  const shapeIds: ShapeId[] = ['stepped-block', 'hole-block', 'inclined-wedge', 'l-bracket'];

  it('prevents bottom dimension labels from overlapping view titles across all 4 shapes and both standards', () => {
    for (const shapeId of shapeIds) {
      for (const standard of standards) {
        const res = generateProjectionSheet(
          shapeId,
          SHAPE_CATALOG[shapeId].defaultParams as never,
          { unit: 'mm', standard },
        );
        expect(res.ok).toBe(true);
        if (!res.ok) continue;

        const svg = renderProjectionSheetSvg(res.sheet, res.layout, {
          showDimensions: true,
          showAlignmentGuides: true,
        });

        const viewBoxMatch = /viewBox="0 0 ([0-9.]+) ([0-9.]+)"/.exec(svg);
        expect(viewBoxMatch).not.toBeNull();
        const svgWidth = Number(viewBoxMatch![1]);
        const svgHeight = Number(viewBoxMatch![2]);

        const viewGroupRegex =
          /<g data-view="(front|top|side)" transform="translate\(([0-9.-]+), ([0-9.-]+)\)">([\s\S]*?)<\/g>/g;
        let groupMatch: RegExpExecArray | null;
        const parsedViews: {
          view: 'front' | 'top' | 'side';
          gx: number;
          gy: number;
          titleGlobalTop: number;
          titleGlobalBottom: number;
          minDimGlobalY: number;
        }[] = [];

        while ((groupMatch = viewGroupRegex.exec(svg)) !== null) {
          const viewKey = groupMatch[1] as 'front' | 'top' | 'side';
          const gx = Number(groupMatch[2]);
          const gy = Number(groupMatch[3]);
          const body = groupMatch[4];
          const viewHeight = res.sheet.views[viewKey].height;

          const titleMatch = /<text data-view-title="[^"]+"[^>]*>/.exec(body);
          expect(titleMatch).not.toBeNull();
          const titleY = Number(parseSvgAttr(titleMatch![0], 'y'));
          const titleFontSize = Number(parseSvgAttr(titleMatch![0], 'font-size'));
          const titleTop = titleY - titleFontSize * 0.8;

          const textTags = [...body.matchAll(/<text\b[^>]*>/g)].map((m) => m[0]);
          const dimTexts = textTags.filter((tag) => !tag.includes('data-view-title='));

          let minDimLocalY = Infinity;
          for (const tag of dimTexts) {
            const dimY = Number(parseSvgAttr(tag, 'y'));
            const dimFont = Number(parseSvgAttr(tag, 'font-size'));
            minDimLocalY = Math.min(minDimLocalY, dimY - dimFont);

            // Any dimension label rendered below the view must stay clear above the view title
            if (dimY > viewHeight) {
              const dimBottom = dimY + dimFont * 0.25;
              expect(titleTop - dimBottom).toBeGreaterThanOrEqual(3.0);
            }
          }

          // Title baseline and right/left bounds must fit comfortably inside the SVG viewBox
          expect(gy + titleY + titleFontSize * 0.25).toBeLessThan(svgHeight - 2);
          expect(gx).toBeGreaterThan(2);
          expect(gx + res.sheet.views[viewKey].width).toBeLessThan(svgWidth - 2);

          parsedViews.push({
            view: viewKey,
            gx,
            gy,
            titleGlobalTop: gy + titleTop,
            titleGlobalBottom: gy + titleY + titleFontSize * 0.25,
            minDimGlobalY: gy + minDimLocalY,
          });
        }

        expect(parsedViews).toHaveLength(3);

        // Verify Row 0 view titles never collide with Row 1 top dimension annotations
        const row0Views = parsedViews.filter((v) =>
          res.layout.placements.some((p) => p.view === v.view && p.gridRow === 0),
        );
        const row1Views = parsedViews.filter((v) =>
          res.layout.placements.some((p) => p.view === v.view && p.gridRow === 1),
        );
        const maxRow0TitleBottom = Math.max(...row0Views.map((v) => v.titleGlobalBottom));
        const minRow1DimTop = Math.min(...row1Views.map((v) => v.minDimGlobalY));
        expect(minRow1DimTop - maxRow0TitleBottom).toBeGreaterThanOrEqual(5.0);

        // Verify symbol labels stay strictly inside viewBox
        const symbolLabels = [...svg.matchAll(/<text x="([0-9.-]+)" y="([0-9.-]+)"[^>]*font-size="([0-9.]+)"[^>]*>(?:FIRST-ANGLE|THIRD-ANGLE|ALL DIMENSIONS)/g)];
        expect(symbolLabels).toHaveLength(2);
        for (const label of symbolLabels) {
          const lx = Number(label[1]);
          const ly = Number(label[2]);
          expect(lx).toBeGreaterThan(20);
          expect(lx).toBeLessThan(svgWidth - 20);
          expect(ly).toBeLessThan(svgHeight - 2);
        }
      }
    }
  });

  it('keeps symbol and labels inside viewBox even for very shallow depth (depth = 6 mm)', () => {
    const res = generateProjectionSheet(
      'stepped-block',
      { length: 80, height: 50, depth: 6, stepLength: 30, stepHeight: 20 },
      { unit: 'mm', standard: 'first-angle' },
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const svg = renderProjectionSheetSvg(res.sheet, res.layout);
    const viewBoxMatch = /viewBox="0 0 ([0-9.]+) ([0-9.]+)"/.exec(svg);
    expect(viewBoxMatch).not.toBeNull();
    const svgWidth = Number(viewBoxMatch![1]);
    const svgHeight = Number(viewBoxMatch![2]);

    const bottomNote = /<text x="([0-9.-]+)" y="([0-9.-]+)"[^>]*>ALL DIMENSIONS IN MM<\/text>/.exec(
      svg,
    );
    expect(bottomNote).not.toBeNull();
    expect(Number(bottomNote![1]) + 20).toBeLessThanOrEqual(svgWidth);
    expect(Number(bottomNote![2]) + 2).toBeLessThanOrEqual(svgHeight);
  });
});
