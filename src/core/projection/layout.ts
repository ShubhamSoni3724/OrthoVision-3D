import type {
  OrthographicView2D,
  ProjectionStandard,
  ViewPlacement,
  ViewType,
} from '@/core/types';

export interface SheetLayoutOptions {
  margin?: number;
  viewGap?: number;
}

export interface ComputedSheetLayout {
  placements: ViewPlacement[];
  totalWidth: number;
  totalHeight: number;
  frontTopColWidth: number;
  sideColWidth: number;
  topRowHeight: number;
  bottomRowHeight: number;
}

/**
 * Computes aligned 2D view placements for First-Angle (default) and Third-Angle projection:
 *
 * First-Angle (ISO):
 *   [ Front ] [ Left Side ]
 *   [ Top   ] [ Title/Sym ]
 *
 * Third-Angle (ANSI):
 *   [ Top   ] [ Title/Sym ]
 *   [ Front ] [ Right Side ]
 */
export function computeProjectionLayout(
  standard: ProjectionStandard,
  views: Record<ViewType, OrthographicView2D>,
  options: SheetLayoutOptions = {},
): ComputedSheetLayout {
  const margin = options.margin ?? 24;
  const viewGap = options.viewGap ?? 32;

  const front = views.front;
  const top = views.top;
  const side = views.side;

  const frontTopColWidth = Math.max(front.width, top.width);
  const sideColWidth = side.width;

  if (standard === 'first-angle') {
    const topRowHeight = Math.max(front.height, side.height);
    const bottomRowHeight = top.height;

    const col0X = margin;
    const col1X = margin + frontTopColWidth + viewGap;
    const row0Y = margin;
    const row1Y = margin + topRowHeight + viewGap;

    const placements: ViewPlacement[] = [
      { view: 'front', gridCol: 0, gridRow: 0, x: col0X, y: row0Y },
      { view: 'side', gridCol: 1, gridRow: 0, x: col1X, y: row0Y },
      { view: 'top', gridCol: 0, gridRow: 1, x: col0X, y: row1Y },
    ];

    return {
      placements,
      totalWidth: margin * 2 + frontTopColWidth + viewGap + sideColWidth,
      totalHeight: margin * 2 + topRowHeight + viewGap + bottomRowHeight,
      frontTopColWidth,
      sideColWidth,
      topRowHeight,
      bottomRowHeight,
    };
  }

  // Third-Angle: Top above Front; Right Side to the right of Front
  const topRowHeight = top.height;
  const bottomRowHeight = Math.max(front.height, side.height);

  const col0X = margin;
  const col1X = margin + frontTopColWidth + viewGap;
  const row0Y = margin;
  const row1Y = margin + topRowHeight + viewGap;

  const placements: ViewPlacement[] = [
    { view: 'top', gridCol: 0, gridRow: 0, x: col0X, y: row0Y },
    { view: 'front', gridCol: 0, gridRow: 1, x: col0X, y: row1Y },
    { view: 'side', gridCol: 1, gridRow: 1, x: col1X, y: row1Y },
  ];

  return {
    placements,
    totalWidth: margin * 2 + frontTopColWidth + viewGap + sideColWidth,
    totalHeight: margin * 2 + topRowHeight + viewGap + bottomRowHeight,
    frontTopColWidth,
    sideColWidth,
    topRowHeight,
    bottomRowHeight,
  };
}
