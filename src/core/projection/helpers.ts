import type {
  Circle2D,
  DimensionAnnotation2D,
  Line2D,
  LineStyle,
  OrthographicView2D,
  Point2D,
  ProjectionPrimitive,
  ViewType,
} from '@/core/types';
import { normalizeAndDedupePrimitives } from './dedupe';

export function line2D(
  style: LineStyle,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): Line2D {
  return {
    kind: 'line',
    style,
    start: { x: x1, y: y1 },
    end: { x: x2, y: y2 },
  };
}

export function circle2D(
  style: LineStyle,
  cx: number,
  cy: number,
  radius: number,
): Circle2D {
  return {
    kind: 'circle',
    style,
    center: { x: cx, y: cy },
    radius,
  };
}

export function rectLines(
  style: LineStyle,
  x: number,
  y: number,
  width: number,
  height: number,
): Line2D[] {
  return [
    line2D(style, x, y, x + width, y),
    line2D(style, x + width, y, x + width, y + height),
    line2D(style, x + width, y + height, x, y + height),
    line2D(style, x, y + height, x, y),
  ];
}

/**
 * Converts a centered XY geometry profile (origin at bounding box center)
 * into closed visible boundary lines in `[0, width] x [0, height]` view coordinates.
 */
export function profileToVisibleLines(
  profileXY: readonly Point2D[],
  width: number,
  height: number,
): Line2D[] {
  const halfW = width * 0.5;
  const halfH = height * 0.5;
  const lines: Line2D[] = [];

  for (let i = 0; i < profileXY.length; i++) {
    const p0 = profileXY[i];
    const p1 = profileXY[(i + 1) % profileXY.length];
    lines.push(line2D('visible', p0.x + halfW, p0.y + halfH, p1.x + halfW, p1.y + halfH));
  }
  return lines;
}

export function formatMm(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)} mm`;
}

export function dimAnnotation(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  offset: number,
  valueMm: number,
  prefix = '',
): DimensionAnnotation2D {
  return {
    kind: 'dimension',
    start: { x: x1, y: y1 },
    end: { x: x2, y: y2 },
    offset,
    label: `${prefix}${formatMm(valueMm)}`,
  };
}

export function buildView2D(
  view: ViewType,
  label: string,
  width: number,
  height: number,
  primitives: readonly ProjectionPrimitive[],
  dimensions: readonly DimensionAnnotation2D[],
): OrthographicView2D {
  return {
    view,
    label,
    width,
    height,
    primitives: normalizeAndDedupePrimitives(primitives),
    dimensions: [...dimensions],
  };
}
