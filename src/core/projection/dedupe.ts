import type { Circle2D, Line2D, LineStyle, Point2D, ProjectionPrimitive } from '@/core/types';

const COORD_EPS = 1e-5;

function roundCoord(value: number): number {
  const rounded = Math.round(value * 1e6) / 1e6;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function normalizePoint(p: Point2D): Point2D {
  return { x: roundCoord(p.x), y: roundCoord(p.y) };
}

function comparePoints(a: Point2D, b: Point2D): number {
  if (Math.abs(a.x - b.x) > COORD_EPS) {
    return a.x - b.x;
  }
  if (Math.abs(a.y - b.y) > COORD_EPS) {
    return a.y - b.y;
  }
  return 0;
}

interface Interval {
  start: number;
  end: number;
}

function mergeIntervals(intervals: Interval[]): Interval[] {
  if (intervals.length === 0) return [];
  const sorted = [...intervals].sort((a, b) => a.start - b.start);
  const merged: Interval[] = [{ ...sorted[0] }];

  for (let i = 1; i < sorted.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = sorted[i];
    if (curr.start <= prev.end + COORD_EPS) {
      prev.end = Math.max(prev.end, curr.end);
    } else {
      merged.push({ ...curr });
    }
  }
  return merged;
}

function subtractIntervals(subject: Interval[], blockers: Interval[]): Interval[] {
  if (subject.length === 0 || blockers.length === 0) return subject;

  let remaining = [...subject];
  for (const blocker of blockers) {
    const nextRemaining: Interval[] = [];
    for (const seg of remaining) {
      // No overlap
      if (blocker.end <= seg.start + COORD_EPS || blocker.start >= seg.end - COORD_EPS) {
        nextRemaining.push(seg);
        continue;
      }
      // Left remainder
      if (blocker.start > seg.start + COORD_EPS) {
        nextRemaining.push({ start: seg.start, end: blocker.start });
      }
      // Right remainder
      if (blocker.end < seg.end - COORD_EPS) {
        nextRemaining.push({ start: blocker.end, end: seg.end });
      }
    }
    remaining = nextRemaining;
  }
  return remaining;
}

interface CollinearGroup {
  ux: number;
  uy: number;
  originX: number;
  originY: number;
  visible: Interval[];
  hidden: Interval[];
  centerline: Interval[];
  dimension: Interval[];
}

function getLineBucketKey(line: Line2D): {
  key: string;
  ux: number;
  uy: number;
  originX: number;
  originY: number;
  t0: number;
  t1: number;
} | null {
  const dx = line.end.x - line.start.x;
  const dy = line.end.y - line.start.y;
  const len = Math.hypot(dx, dy);
  if (len <= COORD_EPS) {
    return null;
  }

  let ux = dx / len;
  let uy = dy / len;
  // Canonicalize direction: ux > 0, or if vertical (ux ~= 0), uy > 0
  if (ux < -COORD_EPS || (Math.abs(ux) <= COORD_EPS && uy < 0)) {
    ux = -ux;
    uy = -uy;
  }

  // Signed perpendicular offset from origin (normal = (-uy, ux))
  const offset = -uy * line.start.x + ux * line.start.y;
  const originX = -uy * offset;
  const originY = ux * offset;

  const p0 = line.start.x * ux + line.start.y * uy;
  const p1 = line.end.x * ux + line.end.y * uy;
  const t0 = Math.min(p0, p1);
  const t1 = Math.max(p0, p1);

  // Quantize angle and perpendicular offset for grouping collinear lines
  const angleKey = Math.round(Math.atan2(uy, ux) * 1e5);
  const offsetKey = Math.round(offset * 1e4);
  const key = `${angleKey}:${offsetKey}`;

  return { key, ux, uy, originX, originY, t0, t1 };
}

const STYLE_PRIORITY: Record<LineStyle, number> = {
  visible: 0,
  hidden: 1,
  centerline: 2,
  dimension: 3,
};

/**
 * Removes zero-length segments, merges overlapping collinear lines of the same style,
 * clips hidden lines wherever a collinear visible edge covers them, and returns a
 * deterministically ordered array of clean 2D primitives.
 */
export function normalizeAndDedupePrimitives(
  primitives: readonly ProjectionPrimitive[],
): ProjectionPrimitive[] {
  const groups = new Map<string, CollinearGroup>();
  const circles = new Map<string, Circle2D>();

  for (const prim of primitives) {
    if (prim.kind === 'circle') {
      if (prim.radius <= COORD_EPS) continue;
      const c = normalizePoint(prim.center);
      const r = roundCoord(prim.radius);
      const circleKey = `${c.x},${c.y},${r}`;
      const existing = circles.get(circleKey);
      if (!existing || STYLE_PRIORITY[prim.style] < STYLE_PRIORITY[existing.style]) {
        circles.set(circleKey, {
          kind: 'circle',
          style: prim.style,
          center: c,
          radius: r,
        });
      }
      continue;
    }

    const bucket = getLineBucketKey(prim);
    if (!bucket) continue;

    let group = groups.get(bucket.key);
    if (!group) {
      group = {
        ux: bucket.ux,
        uy: bucket.uy,
        originX: bucket.originX,
        originY: bucket.originY,
        visible: [],
        hidden: [],
        centerline: [],
        dimension: [],
      };
      groups.set(bucket.key, group);
    }

    const interval = { start: bucket.t0, end: bucket.t1 };
    group[prim.style].push(interval);
  }

  const resolvedLines: Line2D[] = [];

  for (const group of groups.values()) {
    const visibleMerged = mergeIntervals(group.visible);
    const hiddenMerged = subtractIntervals(mergeIntervals(group.hidden), visibleMerged);
    const centerlineMerged = mergeIntervals(group.centerline);
    const dimensionMerged = mergeIntervals(group.dimension);

    const emit = (intervals: Interval[], style: LineStyle) => {
      for (const iv of intervals) {
        if (iv.end - iv.start <= COORD_EPS) continue;
        const pA = normalizePoint({
          x: group.originX + group.ux * iv.start,
          y: group.originY + group.uy * iv.start,
        });
        const pB = normalizePoint({
          x: group.originX + group.ux * iv.end,
          y: group.originY + group.uy * iv.end,
        });
        const [start, end] = comparePoints(pA, pB) <= 0 ? [pA, pB] : [pB, pA];
        resolvedLines.push({ kind: 'line', style, start, end });
      }
    };

    emit(visibleMerged, 'visible');
    emit(hiddenMerged, 'hidden');
    emit(centerlineMerged, 'centerline');
    emit(dimensionMerged, 'dimension');
  }

  resolvedLines.sort((a, b) => {
    const pDiff = STYLE_PRIORITY[a.style] - STYLE_PRIORITY[b.style];
    if (pDiff !== 0) return pDiff;
    const sDiff = comparePoints(a.start, b.start);
    if (sDiff !== 0) return sDiff;
    return comparePoints(a.end, b.end);
  });

  const resolvedCircles = [...circles.values()].sort((a, b) => {
    const pDiff = STYLE_PRIORITY[a.style] - STYLE_PRIORITY[b.style];
    if (pDiff !== 0) return pDiff;
    const cDiff = comparePoints(a.center, b.center);
    if (cDiff !== 0) return cDiff;
    return a.radius - b.radius;
  });

  return [...resolvedLines, ...resolvedCircles];
}
