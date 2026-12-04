import {
  convertParamsToMillimetres,
  hasBlockingErrors,
  SHAPE_DEFINITIONS,
} from '@/core/geometry';
import type {
  OrthographicView2D,
  ProjectionSheet2D,
  ProjectionStandard,
  ShapeId,
  ShapeParamsMap,
  Unit,
  ValidationIssue,
  ViewType,
} from '@/core/types';
import { computeProjectionLayout, type ComputedSheetLayout } from './layout';
import { projectHoleBlock } from './shapes/holeBlock';
import { projectInclinedWedge } from './shapes/inclinedWedge';
import { projectLBracket } from './shapes/lBracket';
import { projectSteppedBlock } from './shapes/steppedBlock';

export * from './dedupe';
export * from './helpers';
export * from './layout';
export * from './svgRenderer';
export * from './shapes/steppedBlock';
export * from './shapes/holeBlock';
export * from './shapes/inclinedWedge';
export * from './shapes/lBracket';

export type ShapeProjector<K extends ShapeId = ShapeId> = (
  paramsMm: ShapeParamsMap[K],
  standard: ProjectionStandard,
) => Record<ViewType, OrthographicView2D>;

const SHAPE_PROJECTORS: { [K in ShapeId]: ShapeProjector<K> } = {
  'stepped-block': projectSteppedBlock,
  'hole-block': projectHoleBlock,
  'inclined-wedge': projectInclinedWedge,
  'l-bracket': projectLBracket,
};

export interface ProjectionBuildSuccess<K extends ShapeId = ShapeId> {
  ok: true;
  shapeId: K;
  paramsMm: ShapeParamsMap[K];
  issues: ValidationIssue[];
  sheet: ProjectionSheet2D;
  layout: ComputedSheetLayout;
}

export interface ProjectionBuildFailure<K extends ShapeId = ShapeId> {
  ok: false;
  shapeId: K;
  paramsMm: ShapeParamsMap[K];
  issues: ValidationIssue[];
  sheet: null;
  layout: null;
}

export type ProjectionBuildResult<K extends ShapeId = ShapeId> =
  | ProjectionBuildSuccess<K>
  | ProjectionBuildFailure<K>;

/**
 * Normalizes user dimensions to millimetres, validates geometry constraints,
 * and analytically computes Front, Top, and Side 2D orthographic projections
 * arranged in First-Angle (default) or Third-Angle layout.
 */
export function generateProjectionSheet<K extends ShapeId>(
  shapeId: K,
  params: ShapeParamsMap[K],
  options: {
    unit?: Unit;
    standard?: ProjectionStandard;
  } = {},
): ProjectionBuildResult<K> {
  const unit = options.unit ?? 'mm';
  const standard = options.standard ?? 'first-angle';
  const paramsMm = convertParamsToMillimetres(shapeId, params, unit);
  const issues = SHAPE_DEFINITIONS[shapeId].validate(paramsMm);

  if (hasBlockingErrors(issues)) {
    return {
      ok: false,
      shapeId,
      paramsMm,
      issues,
      sheet: null,
      layout: null,
    };
  }

  const views = SHAPE_PROJECTORS[shapeId](paramsMm, standard);
  const layout = computeProjectionLayout(standard, views);

  const sheet: ProjectionSheet2D = {
    standard,
    unit: 'mm',
    views,
    placements: layout.placements,
    warnings: issues.filter((i) => i.severity === 'warning').map((i) => i.message),
  };

  return {
    ok: true,
    shapeId,
    paramsMm,
    issues,
    sheet,
    layout,
  };
}
