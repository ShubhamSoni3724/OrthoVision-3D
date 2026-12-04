import { clampCropBox } from '@/core/image';
import {
  computeSvgSheetMetrics,
  generateProjectionSheet,
  renderProjectionSheetSvg,
} from '@/core/projection';
import type {
  ProjectionStandard,
  ReferenceCropBox,
  ReferenceDrawing,
  ShapeId,
  ShapeParamsMap,
  Unit,
  ViewType,
} from '@/core/types';

export type SampleDrawingId =
  | 'sample-stepped-block'
  | 'sample-hole-block'
  | 'sample-inclined-wedge'
  | 'sample-l-bracket';

export interface SampleDrawingDefinition<K extends ShapeId = ShapeId> {
  id: SampleDrawingId;
  title: string;
  shapeId: K;
  shapeName: string;
  summary: string;
  dimensionsSummary: string;
  unit: Unit;
  projectionStandard: ProjectionStandard;
  params: ShapeParamsMap[K];
  fileName: string;
  dataUrl: string;
  width: number;
  height: number;
  crops: Record<ViewType, ReferenceCropBox>;
}

const SAMPLE_PIXEL_SCALE = 6;

/**
 * Per-view crop margins (mm) tuned to enclose each view's geometry, outer dimension labels,
 * and view title with comfortable clearance while preventing overlap across the 44 mm viewGap.
 */
const VIEW_CROP_PADDING_MM: Record<
  ViewType,
  { left: number; right: number; top: number; bottom: number }
> = {
  front: { left: 25, right: 24, top: 16, bottom: 24.5 },
  top: { left: 8, right: 25, top: 10, bottom: 25 },
  side: { left: 8, right: 25, top: 16, bottom: 24.5 },
};

function buildSampleEntry<K extends ShapeId>(config: {
  id: SampleDrawingId;
  title: string;
  shapeId: K;
  shapeName: string;
  summary: string;
  dimensionsSummary: string;
  params: ShapeParamsMap[K];
  fileName: string;
}): SampleDrawingDefinition<K> {
  const unit: Unit = 'mm';
  const projectionStandard: ProjectionStandard = 'first-angle';

  const projection = generateProjectionSheet(config.shapeId, config.params, {
    unit,
    standard: projectionStandard,
  });
  if (!projection.ok) {
    throw new Error(`Invalid built-in sample parameters for ${config.id}`);
  }

  const metrics = computeSvgSheetMetrics(projection.sheet, projection.layout, true);
  const svg = renderProjectionSheetSvg(projection.sheet, projection.layout, {
    showDimensions: true,
    showAlignmentGuides: true,
    title: `${config.title} (${config.shapeName})`,
    pixelScale: SAMPLE_PIXEL_SCALE,
  });

  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const width = Math.round(metrics.svgWidth * SAMPLE_PIXEL_SCALE);
  const height = Math.round(metrics.svgHeight * SAMPLE_PIXEL_SCALE);

  const crops = {} as Record<ViewType, ReferenceCropBox>;
  for (const placement of projection.layout.placements) {
    const view = projection.sheet.views[placement.view];
    const pad = VIEW_CROP_PADDING_MM[placement.view];

    crops[placement.view] = clampCropBox({
      x: (placement.x - pad.left) / metrics.svgWidth,
      y: (placement.y - pad.top) / metrics.svgHeight,
      width: (view.width + pad.left + pad.right) / metrics.svgWidth,
      height: (view.height + pad.top + pad.bottom) / metrics.svgHeight,
    });
  }

  return {
    ...config,
    unit,
    projectionStandard,
    dataUrl,
    width,
    height,
    crops,
  };
}

export const SAMPLE_DRAWINGS: readonly SampleDrawingDefinition[] = [
  buildSampleEntry({
    id: 'sample-stepped-block',
    title: 'Stepped Guide Block',
    shapeId: 'stepped-block',
    shapeName: 'Stepped Block',
    summary: 'Classic top-right step cut showing hidden ledge projection in Left-Side View.',
    dimensionsSummary: '90 × 55 × 40 mm · Step 35 × 20 mm',
    params: {
      length: 90,
      height: 55,
      depth: 40,
      stepLength: 35,
      stepHeight: 20,
    },
    fileName: 'sample-stepped-block.svg',
  }),
  buildSampleEntry({
    id: 'sample-hole-block',
    title: 'Bored Mounting Block',
    shapeId: 'hole-block',
    shapeName: 'Block with Through-Hole',
    summary: 'Front-to-back cylindrical bore with centerlines and dashed hidden edges.',
    dimensionsSummary: '80 × 50 × 40 mm · Ø 22 mm bore',
    params: {
      length: 80,
      height: 50,
      depth: 40,
      holeDiameter: 22,
      holeOffsetX: 8,
      holeOffsetY: -4,
      holeAxis: 'front-back',
    },
    fileName: 'sample-hole-block.svg',
  }),
  buildSampleEntry({
    id: 'sample-inclined-wedge',
    title: 'Tapered Wedge Block',
    shapeId: 'inclined-wedge',
    shapeName: 'Inclined Wedge',
    summary: 'Sloped face with flat top land demonstrating foreshortening in Top View.',
    dimensionsSummary: '85 × 50 × 40 mm · Top flat 25 mm',
    params: {
      baseLength: 85,
      height: 50,
      depth: 40,
      topLength: 25,
    },
    fileName: 'sample-inclined-wedge.svg',
  }),
  buildSampleEntry({
    id: 'sample-l-bracket',
    title: 'Structural L-Bracket',
    shapeId: 'l-bracket',
    shapeName: 'L-Bracket',
    summary: 'Upright flange and base plate with hidden inner corner in Left-Side View.',
    dimensionsSummary: '80 × 60 × 45 mm · Base 18 mm, Upright 20 mm',
    params: {
      baseLength: 80,
      baseThickness: 18,
      uprightHeight: 60,
      uprightThickness: 20,
      depth: 45,
    },
    fileName: 'sample-l-bracket.svg',
  }),
];

export function getSampleDrawingById(id: SampleDrawingId): SampleDrawingDefinition {
  const found = SAMPLE_DRAWINGS.find((sample) => sample.id === id);
  if (!found) {
    throw new Error(`Unknown sample drawing ID: ${id}`);
  }
  return found;
}

export function buildSampleReferenceDrawing(sample: SampleDrawingDefinition): ReferenceDrawing {
  return {
    dataUrl: sample.dataUrl,
    fileName: sample.fileName,
    width: sample.width,
    height: sample.height,
    rotationDeg: 0,
    contrastPercent: 100,
    grayscale: false,
    crops: {
      front: { ...sample.crops.front },
      top: { ...sample.crops.top },
      side: { ...sample.crops.side },
    },
  };
}
