import type { ShapeId, ShapeParamsMap, Unit } from '@/core/types';

/** Factor to convert a measurement from the given display unit into millimetres. */
export function unitToMillimetresFactor(unit: Unit): number {
  return unit === 'cm' ? 10 : 1;
}

/** Converts a single scalar dimension from `unit` to millimetres. */
export function toMillimetres(value: number, unit: Unit): number {
  return value * unitToMillimetresFactor(unit);
}

/**
 * Normalizes a shape's parameter object into millimetres so the geometry engine,
 * 3D viewer, and 2D projection engine always operate in one consistent unit (mm).
 */
export function convertParamsToMillimetres<K extends ShapeId>(
  shapeId: K,
  params: ShapeParamsMap[K],
  unit: Unit,
): ShapeParamsMap[K] {
  const factor = unitToMillimetresFactor(unit);
  if (factor === 1) {
    return { ...params };
  }

  switch (shapeId) {
    case 'stepped-block': {
      const p = params as ShapeParamsMap['stepped-block'];
      return {
        length: p.length * factor,
        height: p.height * factor,
        depth: p.depth * factor,
        stepLength: p.stepLength * factor,
        stepHeight: p.stepHeight * factor,
      } as ShapeParamsMap[K];
    }
    case 'hole-block': {
      const p = params as ShapeParamsMap['hole-block'];
      return {
        length: p.length * factor,
        height: p.height * factor,
        depth: p.depth * factor,
        holeDiameter: p.holeDiameter * factor,
        holeOffsetX: p.holeOffsetX * factor,
        holeOffsetY: p.holeOffsetY * factor,
        holeAxis: p.holeAxis,
      } as ShapeParamsMap[K];
    }
    case 'inclined-wedge': {
      const p = params as ShapeParamsMap['inclined-wedge'];
      return {
        baseLength: p.baseLength * factor,
        height: p.height * factor,
        depth: p.depth * factor,
        topLength: p.topLength * factor,
      } as ShapeParamsMap[K];
    }
    case 'l-bracket': {
      const p = params as ShapeParamsMap['l-bracket'];
      return {
        baseLength: p.baseLength * factor,
        baseThickness: p.baseThickness * factor,
        uprightHeight: p.uprightHeight * factor,
        uprightThickness: p.uprightThickness * factor,
        depth: p.depth * factor,
      } as ShapeParamsMap[K];
    }
  }
}
