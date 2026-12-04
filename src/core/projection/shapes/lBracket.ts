import { getLBracketProfileXY } from '@/core/geometry';
import type {
  LBracketParams,
  OrthographicView2D,
  ProjectionStandard,
  ViewType,
} from '@/core/types';
import { buildView2D, dimAnnotation, line2D, profileToVisibleLines, rectLines } from '../helpers';

/**
 * Generates analytical Front, Top, and Side 2D orthographic views for an L-Bracket.
 */
export function projectLBracket(
  paramsMm: LBracketParams,
  standard: ProjectionStandard,
): Record<ViewType, OrthographicView2D> {
  const { baseLength, baseThickness, uprightHeight, uprightThickness, depth } = paramsMm;

  const front = buildView2D(
    'front',
    'Front View',
    baseLength,
    uprightHeight,
    profileToVisibleLines(getLBracketProfileXY(paramsMm), baseLength, uprightHeight),
    [
      dimAnnotation(0, 0, baseLength, 0, -10, baseLength),
      dimAnnotation(0, 0, 0, uprightHeight, -10, uprightHeight),
      dimAnnotation(0, uprightHeight, uprightThickness, uprightHeight, 8, uprightThickness),
      dimAnnotation(baseLength, 0, baseLength, baseThickness, 10, baseThickness),
    ],
  );

  const top = buildView2D(
    'top',
    'Top View',
    baseLength,
    depth,
    [
      ...rectLines('visible', 0, 0, baseLength, depth),
      line2D('visible', uprightThickness, 0, uprightThickness, depth),
    ],
    [
      dimAnnotation(0, 0, baseLength, 0, -10, baseLength),
      dimAnnotation(baseLength, 0, baseLength, depth, 10, depth),
    ],
  );

  const sideLabel = standard === 'first-angle' ? 'Left-Side View' : 'Right-Side View';
  // Looking from -X (First-Angle Left-Side), the vertical upright wall hides the base flange ledge.
  // Looking from +X (Third-Angle Right-Side), the base flange ledge is directly visible.
  const flangeEdgeStyle = standard === 'first-angle' ? 'hidden' : 'visible';

  const side = buildView2D(
    'side',
    sideLabel,
    depth,
    uprightHeight,
    [
      ...rectLines('visible', 0, 0, depth, uprightHeight),
      line2D(flangeEdgeStyle, 0, baseThickness, depth, baseThickness),
    ],
    [
      dimAnnotation(0, 0, depth, 0, -10, depth),
      dimAnnotation(depth, 0, depth, uprightHeight, 10, uprightHeight),
    ],
  );

  return { front, top, side };
}
