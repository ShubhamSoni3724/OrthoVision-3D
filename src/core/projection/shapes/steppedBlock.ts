import { getSteppedBlockProfileXY } from '@/core/geometry';
import type {
  OrthographicView2D,
  ProjectionStandard,
  SteppedBlockParams,
  ViewType,
} from '@/core/types';
import { buildView2D, dimAnnotation, line2D, profileToVisibleLines, rectLines } from '../helpers';

/**
 * Generates analytical Front, Top, and Side 2D orthographic views for a Stepped Block
 * directly from its geometry definition (in millimetres).
 */
export function projectSteppedBlock(
  paramsMm: SteppedBlockParams,
  standard: ProjectionStandard,
): Record<ViewType, OrthographicView2D> {
  const { length, height, depth, stepLength, stepHeight } = paramsMm;
  const stepX = length - stepLength;
  const stepY = height - stepHeight;

  const front = buildView2D(
    'front',
    'Front View',
    length,
    height,
    profileToVisibleLines(getSteppedBlockProfileXY(paramsMm), length, height),
    [
      dimAnnotation(0, 0, length, 0, -10, length),
      dimAnnotation(0, 0, 0, height, -10, height),
      dimAnnotation(stepX, height, length, height, 8, stepLength),
      dimAnnotation(length, stepY, length, height, 10, stepHeight),
    ],
  );

  const top = buildView2D(
    'top',
    'Top View',
    length,
    depth,
    [
      ...rectLines('visible', 0, 0, length, depth),
      line2D('visible', stepX, 0, stepX, depth),
    ],
    [
      dimAnnotation(0, 0, length, 0, -10, length),
      dimAnnotation(length, 0, length, depth, 10, depth),
    ],
  );

  const sideLabel = standard === 'first-angle' ? 'Left-Side View' : 'Right-Side View';
  // Looking from -X (First-Angle Left-Side), the tall left block covers the lower step ledge -> hidden.
  // Looking from +X (Third-Angle Right-Side), the lower step ledge faces the observer -> visible.
  const stepEdgeStyle = standard === 'first-angle' ? 'hidden' : 'visible';

  const side = buildView2D(
    'side',
    sideLabel,
    depth,
    height,
    [
      ...rectLines('visible', 0, 0, depth, height),
      line2D(stepEdgeStyle, 0, stepY, depth, stepY),
    ],
    [
      dimAnnotation(0, 0, depth, 0, -10, depth),
      dimAnnotation(depth, 0, depth, height, 10, height),
    ],
  );

  return { front, top, side };
}
