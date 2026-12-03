import { SHAPE_CATALOG } from '@/core/shapes';
import type { LBracketParams, Point2D, ShapeDefinition } from '@/core/types';
import { extrudeProfileZ } from '../meshBuilder';
import { hasBlockingErrors, validateLBracket } from '../validators';

/** Returns the 2D XY front profile of an L-Bracket centered around the origin. */
export function getLBracketProfileXY(params: LBracketParams): Point2D[] {
  const hx = params.baseLength * 0.5;
  const hy = params.uprightHeight * 0.5;

  return [
    { x: -hx, y: -hy },
    { x: hx, y: -hy },
    { x: hx, y: -hy + params.baseThickness },
    { x: -hx + params.uprightThickness, y: -hy + params.baseThickness },
    { x: -hx + params.uprightThickness, y: hy },
    { x: -hx, y: hy },
  ];
}

export const lBracketDefinition: ShapeDefinition<'l-bracket'> = {
  ...SHAPE_CATALOG['l-bracket'],
  validate: validateLBracket,
  getBoundingBox: (params) => ({
    width: params.baseLength,
    height: params.uprightHeight,
    depth: params.depth,
  }),
  buildMesh: (params) => {
    const issues = validateLBracket(params);
    if (hasBlockingErrors(issues)) {
      throw new Error(`Invalid L-Bracket dimensions: ${issues[0]?.message}`);
    }
    return extrudeProfileZ(getLBracketProfileXY(params), params.depth, {
      width: params.baseLength,
      height: params.uprightHeight,
      depth: params.depth,
    });
  },
};
