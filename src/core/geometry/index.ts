import type {
  IndexedMeshData,
  ShapeDefinition,
  ShapeId,
  ShapeParamsMap,
  Unit,
  ValidationIssue,
} from '@/core/types';
import { holeBlockDefinition } from './shapes/holeBlock';
import { inclinedWedgeDefinition } from './shapes/inclinedWedge';
import { lBracketDefinition } from './shapes/lBracket';
import { steppedBlockDefinition } from './shapes/steppedBlock';
import { convertParamsToMillimetres } from './units';
import { hasBlockingErrors } from './validators';

export * from './meshBuilder';
export * from './meshCheck';
export * from './units';
export * from './validators';
export * from './shapes/steppedBlock';
export * from './shapes/holeBlock';
export * from './shapes/inclinedWedge';
export * from './shapes/lBracket';

/** Authoritative registry of all 4 parametric shape definitions (operating in mm). */
export const SHAPE_DEFINITIONS: { [K in ShapeId]: ShapeDefinition<K> } = {
  'stepped-block': steppedBlockDefinition,
  'hole-block': holeBlockDefinition,
  'inclined-wedge': inclinedWedgeDefinition,
  'l-bracket': lBracketDefinition,
};

export interface GeometryBuildSuccess<K extends ShapeId = ShapeId> {
  ok: true;
  shapeId: K;
  paramsMm: ShapeParamsMap[K];
  issues: ValidationIssue[];
  mesh: IndexedMeshData;
}

export interface GeometryBuildFailure<K extends ShapeId = ShapeId> {
  ok: false;
  shapeId: K;
  paramsMm: ShapeParamsMap[K];
  issues: ValidationIssue[];
  mesh: null;
}

export type GeometryBuildResult<K extends ShapeId = ShapeId> =
  | GeometryBuildSuccess<K>
  | GeometryBuildFailure<K>;

/**
 * Normalizes user parameters to millimetres, validates geometry rules, and builds
 * a watertight IndexedMeshData solid when no blocking errors exist.
 */
export function buildValidatedShapeGeometry<K extends ShapeId>(
  shapeId: K,
  params: ShapeParamsMap[K],
  unit: Unit = 'mm',
): GeometryBuildResult<K> {
  const definition = SHAPE_DEFINITIONS[shapeId];
  const paramsMm = convertParamsToMillimetres(shapeId, params, unit);
  const issues = definition.validate(paramsMm);

  if (hasBlockingErrors(issues)) {
    return {
      ok: false,
      shapeId,
      paramsMm,
      issues,
      mesh: null,
    };
  }

  const mesh = definition.buildMesh(paramsMm);
  return {
    ok: true,
    shapeId,
    paramsMm,
    issues,
    mesh,
  };
}
