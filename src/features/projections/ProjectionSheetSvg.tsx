import type { ComputedSheetLayout } from '@/core/projection';
import type {
  DimensionAnnotation2D,
  OrthographicView2D,
  ProjectionPrimitive,
  ProjectionSheet2D,
  ProjectionStandard,
} from '@/core/types';

interface ProjectionSheetSvgProps {
  sheet: ProjectionSheet2D;
  layout: ComputedSheetLayout;
  showDimensions: boolean;
  showAlignmentGuides: boolean;
}

function renderPrimitiveJsx(prim: ProjectionPrimitive, viewHeight: number, index: number) {
  if (prim.kind === 'circle') {
    const stroke =
      prim.style === 'visible' ? '#0f172a' : prim.style === 'hidden' ? '#475569' : '#0284c7';
    const strokeWidth = prim.style === 'visible' ? 0.7 : prim.style === 'hidden' ? 0.45 : 0.35;
    const dash =
      prim.style === 'hidden'
        ? '2.2 1.4'
        : prim.style === 'centerline'
          ? '5 1.5 1.2 1.5'
          : undefined;

    return (
      <circle
        key={`c-${index}`}
        cx={prim.center.x}
        cy={viewHeight - prim.center.y}
        r={prim.radius}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeDasharray={dash}
      />
    );
  }

  const stroke =
    prim.style === 'visible'
      ? '#0f172a'
      : prim.style === 'hidden'
        ? '#475569'
        : prim.style === 'centerline'
          ? '#0284c7'
          : '#64748b';
  const strokeWidth =
    prim.style === 'visible' ? 0.7 : prim.style === 'hidden' ? 0.45 : 0.35;
  const dash =
    prim.style === 'hidden'
      ? '2.2 1.4'
      : prim.style === 'centerline'
        ? '5 1.5 1.2 1.5'
        : undefined;

  return (
    <line
      key={`l-${index}`}
      x1={prim.start.x}
      y1={viewHeight - prim.start.y}
      x2={prim.end.x}
      y2={viewHeight - prim.end.y}
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeDasharray={dash}
      strokeLinecap="round"
    />
  );
}

function renderDimensionJsx(dim: DimensionAnnotation2D, viewHeight: number, index: number) {
  const sx = dim.start.x;
  const sy = viewHeight - dim.start.y;
  const ex = dim.end.x;
  const ey = viewHeight - dim.end.y;
  const isHorizontal = Math.abs(dim.start.y - dim.end.y) < 1e-4;

  if (isHorizontal) {
    const dy = -dim.offset;
    const dimY = sy + dy;
    const midX = (sx + ex) * 0.5;
    const textY = dimY + (dy >= 0 ? 3.8 : -1.5);

    return (
      <g key={`d-${index}`}>
        <line
          x1={sx}
          y1={sy}
          x2={sx}
          y2={dimY + Math.sign(dy) * 1.5}
          stroke="#94a3b8"
          strokeWidth={0.28}
        />
        <line
          x1={ex}
          y1={ey}
          x2={ex}
          y2={dimY + Math.sign(dy) * 1.5}
          stroke="#94a3b8"
          strokeWidth={0.28}
        />
        <line x1={sx} y1={dimY} x2={ex} y2={dimY} stroke="#475569" strokeWidth={0.32} />
        <text
          x={midX}
          y={textY}
          textAnchor="middle"
          fontFamily="ui-monospace, monospace"
          fontSize={3.4}
          fill="#334155"
        >
          {dim.label}
        </text>
      </g>
    );
  }

  const dx = dim.offset;
  const dimX = sx + dx;
  const midY = (sy + ey) * 0.5;
  const textAnchor = dx < 0 ? 'end' : 'start';
  const textX = dimX + (dx < 0 ? -1.4 : 1.4);

  return (
    <g key={`d-${index}`}>
      <line
        x1={sx}
        y1={sy}
        x2={dimX + Math.sign(dx) * 1.5}
        y2={sy}
        stroke="#94a3b8"
        strokeWidth={0.28}
      />
      <line
        x1={ex}
        y1={ey}
        x2={dimX + Math.sign(dx) * 1.5}
        y2={ey}
        stroke="#94a3b8"
        strokeWidth={0.28}
      />
      <line x1={dimX} y1={sy} x2={dimX} y2={ey} stroke="#475569" strokeWidth={0.32} />
      <text
        x={textX}
        y={midY + 1.1}
        textAnchor={textAnchor}
        fontFamily="ui-monospace, monospace"
        fontSize={3.4}
        fill="#334155"
      >
        {dim.label}
      </text>
    </g>
  );
}

function ProjectionSymbol({
  standard,
  cx,
  cy,
}: {
  standard: ProjectionStandard;
  cx: number;
  cy: number;
}) {
  const rSmall = 2.5;
  const rLarge = 4.8;
  const coneLeft = standard === 'first-angle' ? cx - 12 : cx + 2;
  const coneRight = standard === 'first-angle' ? cx - 2 : cx + 12;
  const circleX = standard === 'first-angle' ? cx + 6 : cx - 6;
  const axisLeft = Math.min(coneLeft, circleX - rLarge) - 2;
  const axisRight = Math.max(coneRight, circleX + rLarge) + 2;

  return (
    <g data-projection-symbol={standard}>
      <polygon
        points={`${coneLeft},${cy - rSmall} ${coneRight},${cy - rLarge} ${coneRight},${cy + rLarge} ${coneLeft},${cy + rSmall}`}
        fill="none"
        stroke="#0f172a"
        strokeWidth={0.5}
      />
      <circle cx={circleX} cy={cy} r={rSmall} fill="none" stroke="#0f172a" strokeWidth={0.5} />
      <circle cx={circleX} cy={cy} r={rLarge} fill="none" stroke="#0f172a" strokeWidth={0.5} />
      <line
        x1={axisLeft}
        y1={cy}
        x2={axisRight}
        y2={cy}
        stroke="#0284c7"
        strokeWidth={0.3}
        strokeDasharray="3 1 0.8 1"
      />
      <line
        x1={circleX}
        y1={cy - rLarge - 2}
        x2={circleX}
        y2={cy + rLarge + 2}
        stroke="#0284c7"
        strokeWidth={0.3}
        strokeDasharray="3 1 0.8 1"
      />
    </g>
  );
}

function ViewGroup({
  view,
  x,
  y,
  showDimensions,
}: {
  view: OrthographicView2D;
  x: number;
  y: number;
  showDimensions: boolean;
}) {
  const titleY = view.height + (showDimensions ? 16 : 6.5);

  return (
    <g data-view={view.view} transform={`translate(${x}, ${y})`}>
      {view.primitives.map((p, idx) => renderPrimitiveJsx(p, view.height, idx))}
      {showDimensions && view.dimensions.map((d, idx) => renderDimensionJsx(d, view.height, idx))}
      <text
        x={view.width * 0.5}
        y={titleY}
        textAnchor="middle"
        fontFamily="system-ui, sans-serif"
        fontSize={3.8}
        fontWeight={600}
        fill="#0f172a"
      >
        {view.label.toUpperCase()}
      </text>
    </g>
  );
}

export function ProjectionSheetSvg({
  sheet,
  layout,
  showDimensions,
  showAlignmentGuides,
}: ProjectionSheetSvgProps) {
  const extraBottom = showDimensions ? 14 : 6;
  const svgWidth = layout.totalWidth;
  const svgHeight = layout.totalHeight + extraBottom;

  const frontPlace = layout.placements.find((p) => p.view === 'front')!;
  const topPlace = layout.placements.find((p) => p.view === 'top')!;
  const sidePlace = layout.placements.find((p) => p.view === 'side')!;

  const frontView = sheet.views.front;
  const topView = sheet.views.top;
  const sideView = sheet.views.side;

  const topGuideY = Math.min(frontPlace.y, topPlace.y);
  const botGuideY = Math.max(frontPlace.y + frontView.height, topPlace.y + topView.height);
  const leftGuideX = frontPlace.x;
  const rightGuideX = sidePlace.x + sideView.width;

  const symbolCx = sidePlace.x + Math.max(sideView.width * 0.5, 16);
  const symbolCy = topPlace.y + Math.max(topView.height * 0.45, 10);
  const standardLabel =
    sheet.standard === 'first-angle' ? 'FIRST-ANGLE PROJECTION' : 'THIRD-ANGLE PROJECTION';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${svgWidth} ${svgHeight}`}
      className="h-auto w-full rounded-xl border border-slate-700 bg-white shadow-sm"
      role="img"
      aria-label={standardLabel}
    >
      <rect x={0} y={0} width={svgWidth} height={svgHeight} fill="#ffffff" />
      <rect
        x={2}
        y={2}
        width={svgWidth - 4}
        height={svgHeight - 4}
        fill="none"
        stroke="#94a3b8"
        strokeWidth={0.4}
      />

      {showAlignmentGuides && (
        <g aria-hidden="true">
          <line
            x1={frontPlace.x}
            y1={topGuideY}
            x2={frontPlace.x}
            y2={botGuideY}
            stroke="#cbd5e1"
            strokeWidth={0.25}
            strokeDasharray="1.5 1.5"
          />
          <line
            x1={frontPlace.x + frontView.width}
            y1={topGuideY}
            x2={frontPlace.x + frontView.width}
            y2={botGuideY}
            stroke="#cbd5e1"
            strokeWidth={0.25}
            strokeDasharray="1.5 1.5"
          />
          <line
            x1={leftGuideX}
            y1={frontPlace.y}
            x2={rightGuideX}
            y2={frontPlace.y}
            stroke="#cbd5e1"
            strokeWidth={0.25}
            strokeDasharray="1.5 1.5"
          />
          <line
            x1={leftGuideX}
            y1={frontPlace.y + frontView.height}
            x2={rightGuideX}
            y2={frontPlace.y + frontView.height}
            stroke="#cbd5e1"
            strokeWidth={0.25}
            strokeDasharray="1.5 1.5"
          />
        </g>
      )}

      {layout.placements.map((placement) => (
        <ViewGroup
          key={placement.view}
          view={sheet.views[placement.view]}
          x={placement.x}
          y={placement.y}
          showDimensions={showDimensions}
        />
      ))}

      <ProjectionSymbol standard={sheet.standard} cx={symbolCx} cy={symbolCy} />
      <text
        x={symbolCx}
        y={symbolCy + 11}
        textAnchor="middle"
        fontFamily="system-ui, sans-serif"
        fontSize={3.1}
        fontWeight={600}
        fill="#475569"
      >
        {standardLabel}
      </text>
      <text
        x={symbolCx}
        y={symbolCy + 15.5}
        textAnchor="middle"
        fontFamily="ui-monospace, monospace"
        fontSize={2.9}
        fill="#64748b"
      >
        ALL DIMENSIONS IN MM
      </text>
    </svg>
  );
}
