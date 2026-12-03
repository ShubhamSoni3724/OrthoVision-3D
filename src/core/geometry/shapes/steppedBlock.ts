import { SHAPE_CATALOG } from '@/core/shapes';
import type { Point2D, ShapeDefinition, SteppedBlockParams } from '@/core/types';
import { extrudeProfileZ } from '../meshBuilder';
import { hasBlockingErrors, validateSteppedBlock } from '../validators';

/** Returns the 2D XY front profile of a Stepped Block centered around the origin. */
export function getSteppedBlockProfileXY(params: SteppedBlockParams): Point2D[] {
  const hx = params.length * 0.5;
  const hy = params.height * 0.5;
  const stepX = hx - params.stepLength;
  const stepY = hy - params.stepHeight;

  return [
    { x: -hx, y: -hy },
    { x: hx, y: -hy },
    { x: hx, y: stepY },
    { x: stepX, y: stepY },
    { x: stepX, y: hy },
    { x: -hx, y: hy },
  ];
}

export const steppedBlockDefinition: ShapeDefinition<'stepped-block'> = {
  ...SHAPE_CATALOG['stepped-block'],
  validate: validateSteppedBlock,
  getBoundingBox: (params) => ({
    width: params.length,
    height: params.height,
    depth: params.depth,
  }),
  buildMesh: (params) => {
    const issues = validateSteppedBlock(params);
    if (hasBlockingErrors(issues)) {
      throw new Error(`Invalid Stepped Block dimensions: ${issues[0]?.message}`);
    }
    return extrudeProfileZ(getSteppedBlockProfileXY(params), params.depth, {
      width: params.length,
      height: params.height,
      depth: params.depth,
    });
  },
};
