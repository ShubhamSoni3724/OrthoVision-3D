import { SHAPE_CATALOG } from '@/core/shapes';
import type { InclinedWedgeParams, Point2D, ShapeDefinition } from '@/core/types';
import { extrudeProfileZ } from './../meshBuilder';
import { hasBlockingErrors, validateInclinedWedge } from '../validators';

/** Returns the 2D XY front profile of an Inclined Wedge centered around the origin. */
export function getInclinedWedgeProfileXY(params: InclinedWedgeParams): Point2D[] {
  const hx = params.baseLength * 0.5;
  const hy = params.height * 0.5;

  if (params.topLength <= 0) {
    return [
      { x: -hx, y: -hy },
      { x: hx, y: -hy },
      { x: -hx, y: hy },
    ];
  }

  return [
    { x: -hx, y: -hy },
    { x: hx, y: -hy },
    { x: -hx + params.topLength, y: hy },
    { x: -hx, y: hy },
  ];
}

export const inclinedWedgeDefinition: ShapeDefinition<'inclined-wedge'> = {
  ...SHAPE_CATALOG['inclined-wedge'],
  validate: validateInclinedWedge,
  getBoundingBox: (params) => ({
    width: params.baseLength,
    height: params.height,
    depth: params.depth,
  }),
  buildMesh: (params) => {
    const issues = validateInclinedWedge(params);
    if (hasBlockingErrors(issues)) {
      throw new Error(`Invalid Inclined Wedge dimensions: ${issues[0]?.message}`);
    }
    return extrudeProfileZ(getInclinedWedgeProfileXY(params), params.depth, {
      width: params.baseLength,
      height: params.height,
      depth: params.depth,
    });
  },
};
