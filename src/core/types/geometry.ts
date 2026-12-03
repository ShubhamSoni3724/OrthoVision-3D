/** Measurement units supported across dimension inputs and drawing sheets. */
export type Unit = 'mm' | 'cm';

/** Standard orthographic projection layout conventions. */
export type ProjectionStandard = 'first-angle' | 'third-angle';

/** Standard primary orthographic views. */
export type ViewType = 'front' | 'top' | 'side';

/** The four parametric shape families supported in MVP v1. */
export type ShapeId = 'stepped-block' | 'hole-block' | 'inclined-wedge' | 'l-bracket';

/** Axis along which a through-hole passes in a rectangular block. */
export type HoleAxis = 'front-back' | 'top-bottom' | 'left-right';

export interface SteppedBlockParams {
  length: number;
  height: number;
  depth: number;
  stepLength: number;
  stepHeight: number;
}

export interface HoleBlockParams {
  length: number;
  height: number;
  depth: number;
  holeDiameter: number;
  holeOffsetX: number;
  holeOffsetY: number;
  holeAxis: HoleAxis;
}

export interface InclinedWedgeParams {
  baseLength: number;
  height: number;
  depth: number;
  topLength: number;
}

export interface LBracketParams {
  baseLength: number;
  baseThickness: number;
  uprightHeight: number;
  uprightThickness: number;
  depth: number;
}

/** Maps each MVP shape ID to its strongly-typed parameter object. */
export interface ShapeParamsMap {
  'stepped-block': SteppedBlockParams;
  'hole-block': HoleBlockParams;
  'inclined-wedge': InclinedWedgeParams;
  'l-bracket': LBracketParams;
}

/** Axis-aligned overall dimensions (width = X, height = Y, depth = Z). */
export interface BoundingBox3D {
  width: number;
  height: number;
  depth: number;
}

/**
 * Pure TypeScript indexed triangle mesh data, completely independent of Three.js.
 * Used by both geometry verification tests and the 3D viewport adapter.
 */
export interface IndexedMeshData {
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint32Array;
  boundingBox: BoundingBox3D;
}

export interface SelectOption {
  value: string;
  label: string;
}

export interface ParameterFieldMeta {
  key: string;
  label: string;
  description: string;
  kind: 'number' | 'select';
  unitAware?: boolean;
  min?: number;
  step?: number;
  options?: SelectOption[];
}

export interface ValidationIssue {
  field: string;
  code: string;
  severity: 'error' | 'warning';
  message: string;
}

/** Descriptor for one parametric shape family (metadata + schema). */
export interface ShapeMetadata<TId extends ShapeId = ShapeId> {
  id: TId;
  name: string;
  shortDescription: string;
  educationalFocus: string;
  defaultParams: ShapeParamsMap[TId];
  fields: ParameterFieldMeta[];
}

/**
 * Full shape module contract to be implemented by each shape in Milestone 2.
 * Separating metadata from builders keeps UI forms and geometry tests cleanly decoupled.
 */
export interface ShapeDefinition<TId extends ShapeId = ShapeId> extends ShapeMetadata<TId> {
  validate: (params: ShapeParamsMap[TId]) => ValidationIssue[];
  getBoundingBox: (params: ShapeParamsMap[TId]) => BoundingBox3D;
  buildMesh: (params: ShapeParamsMap[TId]) => IndexedMeshData;
}
