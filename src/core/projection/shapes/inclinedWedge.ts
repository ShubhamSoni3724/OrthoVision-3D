import { getInclinedWedgeProfileXY } from '@/core/geometry';
import type {
  InclinedWedgeParams,
  OrthographicView2D,
  ProjectionPrimitive,
  ProjectionStandard,
  ViewType,
} from '@/core/types';
import { buildView2D, dimAnnotation, line2D, profileToVisibleLines, rectLines } from '../helpers';

/**
 * Generates analytical Front, Top, and Side 2D orthographic views for an Inclined Wedge.
 */
export function projectInclinedWedge(
  paramsMm: InclinedWedgeParams,
  standard: ProjectionStandard,
): Record<ViewType, OrthographicView2D> {
  const { baseLength, height, depth, topLength } = paramsMm;

  const frontDims = [
    dimAnnotation(0, 0, baseLength, 0, -10, baseLength),
    dimAnnotation(0, 0, 0, height, -10, height),
  ];
  if (topLength > 0) {
    frontDims.push(dimAnnotation(0, height, topLength, height, 8, topLength));
  }

  const front = buildView2D(
    'front',
    'Front View',
    baseLength,
    height,
    profileToVisibleLines(getInclinedWedgeProfileXY(paramsMm), baseLength, height),
    frontDims,
  );

  const topPrimitives: ProjectionPrimitive[] = [...rectLines('visible', 0, 0, baseLength, depth)];
  if (topLength > 0) {
    topPrimitives.push(line2D('visible', topLength, 0, topLength, depth));
  }

  const top = buildView2D('top', 'Top View', baseLength, depth, topPrimitives, [
    dimAnnotation(0, 0, baseLength, 0, -10, baseLength),
    dimAnnotation(baseLength, 0, baseLength, depth, 10, depth),
  ]);

  const sideLabel = standard === 'first-angle' ? 'Left-Side View' : 'Right-Side View';
  const side = buildView2D(
    'side',
    sideLabel,
    depth,
    height,
    rectLines('visible', 0, 0, depth, height),
    [
      dimAnnotation(0, 0, depth, 0, -10, depth),
      dimAnnotation(depth, 0, depth, height, 10, height),
    ],
  );

  return { front, top, side };
}
