import type { ProjectionStandard, ShapeId, ShapeParamsMap, Unit, ViewType } from './geometry';

/** Core workflow steps ordered around the engineering graphics pipeline. */
export type WorkflowStep = 'shape' | 'dimensions' | 'inspect' | 'projections';

/** Normalized (0..1) crop box for marking a view region on a reference image. */
export interface ReferenceCropBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ReferenceDrawing {
  dataUrl: string | null;
  fileName: string | null;
  width: number | null;
  height: number | null;
  rotationDeg: 0 | 90 | 180 | 270;
  contrastPercent: number;
  grayscale: boolean;
  crops: Partial<Record<ViewType, ReferenceCropBox>>;
}

/**
 * Top-level project state contract representing user-confirmed engineering parameters
 * and optional visual reference crops.
 */
export interface DrawingSpec {
  projectTitle: string;
  studentName: string;
  unit: Unit;
  projectionStandard: ProjectionStandard;
  shapeId: ShapeId;
  paramsByShape: ShapeParamsMap;
  referenceDrawing: ReferenceDrawing;
  parametersConfirmed: boolean;
}
