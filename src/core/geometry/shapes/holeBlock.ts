import { SHAPE_CATALOG } from '@/core/shapes';
import type { ShapeDefinition } from '@/core/types';
import { buildBoxWithThroughHole } from '../meshBuilder';
import { hasBlockingErrors, validateHoleBlock } from '../validators';

export const holeBlockDefinition: ShapeDefinition<'hole-block'> = {
  ...SHAPE_CATALOG['hole-block'],
  validate: validateHoleBlock,
  getBoundingBox: (params) => ({
    width: params.length,
    height: params.height,
    depth: params.depth,
  }),
  buildMesh: (params) => {
    const issues = validateHoleBlock(params);
    if (hasBlockingErrors(issues)) {
      const firstError = issues.find((i) => i.severity === 'error');
      throw new Error(`Invalid Block with Through-Hole dimensions: ${firstError?.message}`);
    }
    return buildBoxWithThroughHole({
      length: params.length,
      height: params.height,
      depth: params.depth,
      holeDiameter: params.holeDiameter,
      holeOffsetX: params.holeOffsetX,
      holeOffsetY: params.holeOffsetY,
      holeAxis: params.holeAxis,
    });
  },
};
