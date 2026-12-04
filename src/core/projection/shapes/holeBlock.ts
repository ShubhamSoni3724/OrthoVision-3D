import type {
  HoleBlockParams,
  OrthographicView2D,
  ProjectionPrimitive,
  ProjectionStandard,
  ViewType,
} from '@/core/types';
import { buildView2D, circle2D, dimAnnotation, line2D, rectLines } from '../helpers';

function addCircularHoleWithCenterlines(
  primitives: ProjectionPrimitive[],
  cx: number,
  cy: number,
  radius: number,
  overshoot: number,
): void {
  primitives.push(circle2D('visible', cx, cy, radius));
  primitives.push(line2D('centerline', cx - radius - overshoot, cy, cx + radius + overshoot, cy));
  primitives.push(line2D('centerline', cx, cy - radius - overshoot, cx, cy + radius + overshoot));
}

function addVerticalThroughBore(
  primitives: ProjectionPrimitive[],
  cx: number,
  spanY: number,
  radius: number,
  overshoot: number,
): void {
  primitives.push(line2D('hidden', cx - radius, 0, cx - radius, spanY));
  primitives.push(line2D('hidden', cx + radius, 0, cx + radius, spanY));
  primitives.push(line2D('centerline', cx, -overshoot, cx, spanY + overshoot));
}

function addHorizontalThroughBore(
  primitives: ProjectionPrimitive[],
  cy: number,
  spanX: number,
  radius: number,
  overshoot: number,
): void {
  primitives.push(line2D('hidden', 0, cy - radius, spanX, cy - radius));
  primitives.push(line2D('hidden', 0, cy + radius, spanX, cy + radius));
  primitives.push(line2D('centerline', -overshoot, cy, spanX + overshoot, cy));
}

/**
 * Generates analytical Front, Top, and Side 2D orthographic views for a Block with Through-Hole.
 * Represents the circular view as an exact 2D circle with centerlines and rectangular bore views
 * as dashed hidden lines with an axial centerline.
 */
export function projectHoleBlock(
  paramsMm: HoleBlockParams,
  standard: ProjectionStandard,
): Record<ViewType, OrthographicView2D> {
  const { length, height, depth, holeDiameter, holeOffsetX, holeOffsetY, holeAxis } = paramsMm;
  const radius = holeDiameter * 0.5;
  const overshoot = Math.min(4, Math.max(1.5, radius * 0.25));

  const frontPrimitives: ProjectionPrimitive[] = rectLines('visible', 0, 0, length, height);
  const topPrimitives: ProjectionPrimitive[] = rectLines('visible', 0, 0, length, depth);
  const sidePrimitives: ProjectionPrimitive[] = rectLines('visible', 0, 0, depth, height);

  if (holeAxis === 'front-back') {
    const cx = length * 0.5 + holeOffsetX;
    const cy = height * 0.5 + holeOffsetY;
    addCircularHoleWithCenterlines(frontPrimitives, cx, cy, radius, overshoot);
    addVerticalThroughBore(topPrimitives, cx, depth, radius, overshoot);
    addHorizontalThroughBore(sidePrimitives, cy, depth, radius, overshoot);
  } else if (holeAxis === 'top-bottom') {
    const cxFront = length * 0.5 + holeOffsetX;
    const cyTop = depth * 0.5 - holeOffsetY;
    const sideHoleX = standard === 'first-angle' ? depth * 0.5 + holeOffsetY : depth * 0.5 - holeOffsetY;

    addCircularHoleWithCenterlines(topPrimitives, cxFront, cyTop, radius, overshoot);
    addVerticalThroughBore(frontPrimitives, cxFront, height, radius, overshoot);
    addVerticalThroughBore(sidePrimitives, sideHoleX, height, radius, overshoot);
  } else {
    // left-right
    const cyFront = height * 0.5 + holeOffsetY;
    const cyTop = depth * 0.5 - holeOffsetX;
    const sideHoleX = standard === 'first-angle' ? depth * 0.5 + holeOffsetX : depth * 0.5 - holeOffsetX;

    addCircularHoleWithCenterlines(sidePrimitives, sideHoleX, cyFront, radius, overshoot);
    addHorizontalThroughBore(frontPrimitives, cyFront, length, radius, overshoot);
    addHorizontalThroughBore(topPrimitives, cyTop, length, radius, overshoot);
  }

  const sideLabel = standard === 'first-angle' ? 'Left-Side View' : 'Right-Side View';

  const front = buildView2D('front', 'Front View', length, height, frontPrimitives, [
    dimAnnotation(0, 0, length, 0, -10, length),
    dimAnnotation(0, 0, 0, height, -10, height),
  ]);

  const top = buildView2D('top', 'Top View', length, depth, topPrimitives, [
    dimAnnotation(0, 0, length, 0, -10, length),
    dimAnnotation(length, 0, length, depth, 10, depth),
  ]);

  const side = buildView2D('side', sideLabel, depth, height, sidePrimitives, [
    dimAnnotation(0, 0, depth, 0, -10, depth),
    dimAnnotation(depth, 0, depth, height, 10, height),
  ]);

  return { front, top, side };
}
