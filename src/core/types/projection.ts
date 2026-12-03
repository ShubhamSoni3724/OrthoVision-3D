import type { ProjectionStandard, Unit, ViewType } from './geometry';

/** Engineering drawing line conventions per ISO 128. */
export type LineStyle = 'visible' | 'hidden' | 'centerline' | 'dimension';

export interface Point2D {
  x: number;
  y: number;
}

export interface Line2D {
  kind: 'line';
  style: LineStyle;
  start: Point2D;
  end: Point2D;
}

export interface Circle2D {
  kind: 'circle';
  style: LineStyle;
  center: Point2D;
  radius: number;
}

export interface DimensionAnnotation2D {
  kind: 'dimension';
  start: Point2D;
  end: Point2D;
  offset: number;
  label: string;
}

export type ProjectionPrimitive = Line2D | Circle2D;

/** Analytical 2D orthographic view derived directly from shape geometry definitions. */
export interface OrthographicView2D {
  view: ViewType;
  label: string;
  width: number;
  height: number;
  primitives: ProjectionPrimitive[];
  dimensions: DimensionAnnotation2D[];
}

/** Grid/canvas placement of a view under First-Angle or Third-Angle projection. */
export interface ViewPlacement {
  view: ViewType;
  gridCol: 0 | 1;
  gridRow: 0 | 1;
  x: number;
  y: number;
}

/** Complete multi-view 2D projection data ready for SVG rendering or PDF export. */
export interface ProjectionSheet2D {
  standard: ProjectionStandard;
  unit: Unit;
  views: Record<ViewType, OrthographicView2D>;
  placements: ViewPlacement[];
  warnings: string[];
}
