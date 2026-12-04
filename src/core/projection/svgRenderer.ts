import type {
  DimensionAnnotation2D,
  OrthographicView2D,
  ProjectionPrimitive,
  ProjectionSheet2D,
  ProjectionStandard,
} from '@/core/types';
import type { ComputedSheetLayout } from './layout';

export interface SvgRenderOptions {
  showDimensions?: boolean;
  showAlignmentGuides?: boolean;
  title?: string;
  /** Optional scale factor (px per mm) emitting fixed width/height attributes for raster/canvas use. */
  pixelScale?: number;
}

export const SVG_LAYOUT_CONSTANTS = {
  dimFontSize: 3.4,
  dimHorizTextBelowOffset: 3.8,
  dimHorizTextAboveOffset: -1.5,
  dimVertTextOffset: 1.4,
  titleFontSize: 3.8,
  titleYWithDimensions: 21,
  titleYWithoutDimensions: 7.5,
  symbolHalfWidthPadding: 24,
  symbolBottomPadding: 22,
} as const;

export interface SvgSheetMetrics {
  svgWidth: number;
  svgHeight: number;
  titleOffsetY: number;
  symbolCx: number;
  symbolCy: number;
  topGuideY: number;
  botGuideY: number;
  leftGuideX: number;
  rightGuideX: number;
  standardLabel: string;
}

/**
 * Computes shared SVG dimensions, title spacing, guide endpoints, and symbol coordinates
 * used by both standalone SVG export rendering and the React preview component.
 */
export function computeSvgSheetMetrics(
  sheet: ProjectionSheet2D,
  layout: ComputedSheetLayout,
  showDimensions: boolean,
): SvgSheetMetrics {
  const frontPlace = layout.placements.find((p) => p.view === 'front')!;
  const topPlace = layout.placements.find((p) => p.view === 'top')!;
  const sidePlace = layout.placements.find((p) => p.view === 'side')!;

  const frontView = sheet.views.front;
  const topView = sheet.views.top;
  const sideView = sheet.views.side;

  const titleOffsetY = showDimensions
    ? SVG_LAYOUT_CONSTANTS.titleYWithDimensions
    : SVG_LAYOUT_CONSTANTS.titleYWithoutDimensions;

  const symbolCx = sidePlace.x + Math.max(sideView.width * 0.5, 18);
  const symbolCy = topPlace.y + Math.max(topView.height * 0.42, 10);

  const svgWidth = Math.max(
    layout.totalWidth,
    symbolCx + SVG_LAYOUT_CONSTANTS.symbolHalfWidthPadding,
  );
  const svgHeight = Math.max(
    layout.totalHeight,
    symbolCy + SVG_LAYOUT_CONSTANTS.symbolBottomPadding,
  );

  return {
    svgWidth,
    svgHeight,
    titleOffsetY,
    symbolCx,
    symbolCy,
    topGuideY: Math.min(frontPlace.y, topPlace.y),
    botGuideY: Math.max(frontPlace.y + frontView.height, topPlace.y + topView.height),
    leftGuideX: frontPlace.x,
    rightGuideX: sidePlace.x + sideView.width,
    standardLabel:
      sheet.standard === 'first-angle' ? 'FIRST-ANGLE PROJECTION' : 'THIRD-ANGLE PROJECTION',
  };
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function fmt(n: number): string {
  return (Math.round(n * 1000) / 1000).toString();
}

function renderPrimitiveSvg(prim: ProjectionPrimitive, viewHeight: number): string {
  if (prim.kind === 'circle') {
    const cx = fmt(prim.center.x);
    const cy = fmt(viewHeight - prim.center.y);
    const r = fmt(prim.radius);
    if (prim.style === 'visible') {
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#0f172a" stroke-width="0.7" />`;
    }
    if (prim.style === 'hidden') {
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#475569" stroke-width="0.45" stroke-dasharray="2.2 1.4" />`;
    }
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#0284c7" stroke-width="0.35" stroke-dasharray="5 1.5 1.2 1.5" />`;
  }

  const x1 = fmt(prim.start.x);
  const y1 = fmt(viewHeight - prim.start.y);
  const x2 = fmt(prim.end.x);
  const y2 = fmt(viewHeight - prim.end.y);

  switch (prim.style) {
    case 'visible':
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#0f172a" stroke-width="0.7" stroke-linecap="round" />`;
    case 'hidden':
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#475569" stroke-width="0.45" stroke-dasharray="2.2 1.4" stroke-linecap="round" />`;
    case 'centerline':
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#0284c7" stroke-width="0.35" stroke-dasharray="5 1.5 1.2 1.5" stroke-linecap="round" />`;
    case 'dimension':
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#64748b" stroke-width="0.3" />`;
  }
}

function renderDimensionSvg(dim: DimensionAnnotation2D, viewHeight: number): string {
  const sx = dim.start.x;
  const sy = viewHeight - dim.start.y;
  const ex = dim.end.x;
  const ey = viewHeight - dim.end.y;

  const isHorizontal = Math.abs(dim.start.y - dim.end.y) < 1e-4;

  if (isHorizontal) {
    // offset < 0 means below view in Cartesian +Y-up => +Y in SVG
    const dy = -dim.offset;
    const dimY = sy + dy;
    const midX = (sx + ex) * 0.5;
    const textY =
      dimY +
      (dy >= 0
        ? SVG_LAYOUT_CONSTANTS.dimHorizTextBelowOffset
        : SVG_LAYOUT_CONSTANTS.dimHorizTextAboveOffset);
    return [
      `<line x1="${fmt(sx)}" y1="${fmt(sy)}" x2="${fmt(sx)}" y2="${fmt(dimY + Math.sign(dy) * 1.5)}" stroke="#94a3b8" stroke-width="0.28" />`,
      `<line x1="${fmt(ex)}" y1="${fmt(ey)}" x2="${fmt(ex)}" y2="${fmt(dimY + Math.sign(dy) * 1.5)}" stroke="#94a3b8" stroke-width="0.28" />`,
      `<line x1="${fmt(sx)}" y1="${fmt(dimY)}" x2="${fmt(ex)}" y2="${fmt(dimY)}" stroke="#475569" stroke-width="0.32" />`,
      `<text x="${fmt(midX)}" y="${fmt(textY)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="${SVG_LAYOUT_CONSTANTS.dimFontSize}" fill="#334155">${escapeXml(dim.label)}</text>`,
    ].join('');
  }

  // Vertical edge dimension: offset < 0 -> left of view; offset > 0 -> right of view
  const dx = dim.offset;
  const dimX = sx + dx;
  const midY = (sy + ey) * 0.5;
  const textAnchor = dx < 0 ? 'end' : 'start';
  const textX =
    dimX +
    (dx < 0 ? -SVG_LAYOUT_CONSTANTS.dimVertTextOffset : SVG_LAYOUT_CONSTANTS.dimVertTextOffset);

  return [
    `<line x1="${fmt(sx)}" y1="${fmt(sy)}" x2="${fmt(dimX + Math.sign(dx) * 1.5)}" y2="${fmt(sy)}" stroke="#94a3b8" stroke-width="0.28" />`,
    `<line x1="${fmt(ex)}" y1="${fmt(ey)}" x2="${fmt(dimX + Math.sign(dx) * 1.5)}" y2="${fmt(ey)}" stroke="#94a3b8" stroke-width="0.28" />`,
    `<line x1="${fmt(dimX)}" y1="${fmt(sy)}" x2="${fmt(dimX)}" y2="${fmt(ey)}" stroke="#475569" stroke-width="0.32" />`,
    `<text x="${fmt(textX)}" y="${fmt(midY + 1.1)}" text-anchor="${textAnchor}" font-family="ui-monospace, monospace" font-size="${SVG_LAYOUT_CONSTANTS.dimFontSize}" fill="#334155">${escapeXml(dim.label)}</text>`,
  ].join('');
}

/**
 * Renders the standard ISO 5456-2 projection symbol (truncated cone + concentric circles)
 * indicating First-Angle (cone left, circles right) or Third-Angle (circles left, cone right).
 */
export function renderProjectionSymbolSvg(
  standard: ProjectionStandard,
  cx: number,
  cy: number,
): string {
  const rSmall = 2.5;
  const rLarge = 4.8;

  // Cone always has small end on left, large end on right.
  // First-Angle: cone on left, circles on right (left view projected to the right).
  // Third-Angle: circles on left, cone on right (left view stays on the left).
  const coneLeft = standard === 'first-angle' ? cx - 12 : cx + 2;
  const coneRight = standard === 'first-angle' ? cx - 2 : cx + 12;
  const circleX = standard === 'first-angle' ? cx + 6 : cx - 6;
  const axisLeft = Math.min(coneLeft, circleX - rLarge) - 2;
  const axisRight = Math.max(coneRight, circleX + rLarge) + 2;

  return [
    `<g data-projection-symbol="${standard}">`,
    `<polygon points="${fmt(coneLeft)},${fmt(cy - rSmall)} ${fmt(coneRight)},${fmt(cy - rLarge)} ${fmt(coneRight)},${fmt(cy + rLarge)} ${fmt(coneLeft)},${fmt(cy + rSmall)}" fill="none" stroke="#0f172a" stroke-width="0.5" />`,
    `<circle cx="${fmt(circleX)}" cy="${fmt(cy)}" r="${fmt(rSmall)}" fill="none" stroke="#0f172a" stroke-width="0.5" />`,
    `<circle cx="${fmt(circleX)}" cy="${fmt(cy)}" r="${fmt(rLarge)}" fill="none" stroke="#0f172a" stroke-width="0.5" />`,
    `<line x1="${fmt(axisLeft)}" y1="${fmt(cy)}" x2="${fmt(axisRight)}" y2="${fmt(cy)}" stroke="#0284c7" stroke-width="0.3" stroke-dasharray="3 1 0.8 1" />`,
    `<line x1="${fmt(circleX)}" y1="${fmt(cy - rLarge - 2)}" x2="${fmt(circleX)}" y2="${fmt(cy + rLarge + 2)}" stroke="#0284c7" stroke-width="0.3" stroke-dasharray="3 1 0.8 1" />`,
    `</g>`,
  ].join('');
}

function renderSingleViewGroup(
  view: OrthographicView2D,
  x: number,
  y: number,
  showDimensions: boolean,
  titleOffsetY: number,
): string {
  const prims = view.primitives.map((p) => renderPrimitiveSvg(p, view.height)).join('');
  const dims = showDimensions
    ? view.dimensions.map((d) => renderDimensionSvg(d, view.height)).join('')
    : '';
  const titleY = view.height + titleOffsetY;

  return [
    `<g data-view="${view.view}" transform="translate(${fmt(x)}, ${fmt(y)})">`,
    prims,
    dims,
    `<text data-view-title="${view.view}" x="${fmt(view.width * 0.5)}" y="${fmt(titleY)}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="${SVG_LAYOUT_CONSTANTS.titleFontSize}" font-weight="600" fill="#0f172a">${escapeXml(view.label.toUpperCase())}</text>`,
    `</g>`,
  ].join('');
}

/**
 * Generates a standalone, valid SVG string for the complete multi-view 2D projection sheet.
 * Completely independent of React and Three.js so it can be reused in Milestone 5 PDF/SVG exports.
 */
export function renderProjectionSheetSvg(
  sheet: ProjectionSheet2D,
  layout: ComputedSheetLayout,
  options: SvgRenderOptions = {},
): string {
  const showDimensions = options.showDimensions ?? true;
  const showAlignmentGuides = options.showAlignmentGuides ?? true;
  const metrics = computeSvgSheetMetrics(sheet, layout, showDimensions);

  const frontPlace = layout.placements.find((p) => p.view === 'front')!;
  const frontView = sheet.views.front;

  const guides: string[] = [];
  if (showAlignmentGuides) {
    guides.push(
      `<line x1="${fmt(frontPlace.x)}" y1="${fmt(metrics.topGuideY)}" x2="${fmt(frontPlace.x)}" y2="${fmt(metrics.botGuideY)}" stroke="#cbd5e1" stroke-width="0.25" stroke-dasharray="1.5 1.5" />`,
      `<line x1="${fmt(frontPlace.x + frontView.width)}" y1="${fmt(metrics.topGuideY)}" x2="${fmt(frontPlace.x + frontView.width)}" y2="${fmt(metrics.botGuideY)}" stroke="#cbd5e1" stroke-width="0.25" stroke-dasharray="1.5 1.5" />`,
      `<line x1="${fmt(metrics.leftGuideX)}" y1="${fmt(frontPlace.y)}" x2="${fmt(metrics.rightGuideX)}" y2="${fmt(frontPlace.y)}" stroke="#cbd5e1" stroke-width="0.25" stroke-dasharray="1.5 1.5" />`,
      `<line x1="${fmt(metrics.leftGuideX)}" y1="${fmt(frontPlace.y + frontView.height)}" x2="${fmt(metrics.rightGuideX)}" y2="${fmt(frontPlace.y + frontView.height)}" stroke="#cbd5e1" stroke-width="0.25" stroke-dasharray="1.5 1.5" />`,
    );
  }

  const viewsSvg = layout.placements
    .map((p) =>
      renderSingleViewGroup(sheet.views[p.view], p.x, p.y, showDimensions, metrics.titleOffsetY),
    )
    .join('');

  const sizeAttrs = options.pixelScale
    ? `width="${Math.round(metrics.svgWidth * options.pixelScale)}" height="${Math.round(metrics.svgHeight * options.pixelScale)}"`
    : 'width="100%"';

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fmt(metrics.svgWidth)} ${fmt(metrics.svgHeight)}" ${sizeAttrs} role="img" aria-label="${escapeXml(options.title ?? metrics.standardLabel)}">`,
    `<rect x="0" y="0" width="${fmt(metrics.svgWidth)}" height="${fmt(metrics.svgHeight)}" fill="#ffffff" />`,
    `<rect x="2" y="2" width="${fmt(metrics.svgWidth - 4)}" height="${fmt(metrics.svgHeight - 4)}" fill="none" stroke="#94a3b8" stroke-width="0.4" />`,
    guides.join(''),
    viewsSvg,
    renderProjectionSymbolSvg(sheet.standard, metrics.symbolCx, metrics.symbolCy),
    `<text x="${fmt(metrics.symbolCx)}" y="${fmt(metrics.symbolCy + 11)}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="3.1" font-weight="600" fill="#475569">${metrics.standardLabel}</text>`,
    `<text x="${fmt(metrics.symbolCx)}" y="${fmt(metrics.symbolCy + 15.5)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="2.9" fill="#64748b">ALL DIMENSIONS IN MM</text>`,
    `</svg>`,
  ].join('');
}
