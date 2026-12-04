import { useState } from 'react';
import { FileSpreadsheet, XCircle } from 'lucide-react';
import { generateProjectionSheet } from '@/core/projection';
import { SHAPE_CATALOG } from '@/core/shapes';
import type { ProjectionStandard, ViewType } from '@/core/types';
import { useProjectStore } from '@/store/useProjectStore';
import { ProjectionSheetSvg } from './ProjectionSheetSvg';

export function ProjectionsStep() {
  const spec = useProjectStore((s) => s.spec);
  const setProjectionStandard = useProjectStore((s) => s.setProjectionStandard);
  const setActiveStep = useProjectStore((s) => s.setActiveStep);

  const [showDimensions, setShowDimensions] = useState(true);
  const [showAlignmentGuides, setShowAlignmentGuides] = useState(true);

  const shapeMeta = SHAPE_CATALOG[spec.shapeId];
  const activeParams = spec.paramsByShape[spec.shapeId];

  const projectionResult = generateProjectionSheet(spec.shapeId, activeParams, {
    unit: spec.unit,
    standard: spec.projectionStandard,
  });

  const standards: { value: ProjectionStandard; label: string }[] = [
    { value: 'first-angle', label: 'First-Angle (Default)' },
    { value: 'third-angle', label: 'Third-Angle' },
  ];

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">
            2D Orthographic Projections — {shapeMeta.name}
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Generated analytically in millimetres from shape definitions (independent of Three.js).
          </p>
        </div>

        <div
          role="group"
          aria-label="Projection standard"
          className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5"
        >
          {standards.map((std) => (
            <button
              key={std.value}
              type="button"
              onClick={() => setProjectionStandard(std.value)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                spec.projectionStandard === std.value
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {std.label}
            </button>
          ))}
        </div>
      </div>

      {projectionResult.ok ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/65 px-3.5 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-4 text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 bg-slate-100" />
                Visible
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-slate-400" />
                Hidden
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 border-t border-dashed border-sky-400" />
                Centerline
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-slate-300">
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={showDimensions}
                  onChange={(e) => setShowDimensions(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-950 text-sky-500"
                />
                Dimensions
              </label>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={showAlignmentGuides}
                  onChange={(e) => setShowAlignmentGuides(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-950 text-sky-500"
                />
                Alignment Guides
              </label>
            </div>
          </div>

          <ProjectionSheetSvg
            sheet={projectionResult.sheet}
            layout={projectionResult.layout}
            showDimensions={showDimensions}
            showAlignmentGuides={showAlignmentGuides}
          />

          <div className="grid gap-2.5 sm:grid-cols-3">
            {(['front', 'top', 'side'] as ViewType[]).map((viewKey) => {
              const view = projectionResult.sheet.views[viewKey];
              const visibleCount = view.primitives.filter((p) => p.style === 'visible').length;
              const hiddenCount = view.primitives.filter((p) => p.style === 'hidden').length;
              const centerCount = view.primitives.filter((p) => p.style === 'centerline').length;

              return (
                <div
                  key={viewKey}
                  className="rounded-xl border border-slate-800 bg-slate-900/65 p-3 text-xs"
                >
                  <p className="font-semibold text-white">{view.label}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                    {view.width} × {view.height} mm
                  </p>
                  <p className="mt-1.5 text-[11px] text-slate-300">
                    Visible: {visibleCount} · Hidden: {hiddenCount} · Center: {centerCount}
                  </p>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-4 text-xs text-rose-200">
          <div className="flex items-center gap-2 font-semibold">
            <XCircle className="h-4 w-4 text-rose-400" aria-hidden="true" />
            Cannot generate 2D projections: fix dimension validation errors in Step 2.
          </div>
          <button
            type="button"
            onClick={() => setActiveStep('dimensions')}
            className="mt-3 rounded-lg bg-rose-500/20 px-3 py-1.5 font-semibold text-rose-100 hover:bg-rose-500/30"
          >
            Go to Dimensions
          </button>
        </div>
      )}

      <div className="rounded-xl border border-amber-500/30 bg-amber-950/25 p-3.5 text-xs text-amber-200/85">
        <div className="flex items-start gap-2.5">
          <FileSpreadsheet className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
          <span>
            Title-block sheet formatting, combined 2D+3D presentation sheets, and PNG/PDF/STL file
            exports are scheduled for Milestone 5.
          </span>
        </div>
      </div>
    </section>
  );
}
