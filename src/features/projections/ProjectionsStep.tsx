import { FileSpreadsheet } from 'lucide-react';
import { useProjectStore } from '@/store/useProjectStore';

export function ProjectionsStep() {
  const projectionStandard = useProjectStore((s) => s.spec.projectionStandard);
  const unit = useProjectStore((s) => s.spec.unit);

  const isFirstAngle = projectionStandard === 'first-angle';

  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-amber-500/30 bg-amber-950/30 p-4">
        <div className="flex items-start gap-3">
          <FileSpreadsheet className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-amber-100">
              Independent 2D Projections & Exports (Planned for Milestones 3 & 5)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-amber-200/85">
              2D orthographic views (visible edges, dashed hidden lines, and centerlines) will be
              computed directly from the shape geometry definitions—independent of Three.js—in
              Milestone 3, followed by PNG/PDF/STL exports in Milestone 5.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          Active Layout Rule: {isFirstAngle ? 'First-Angle Projection (Default)' : 'Third-Angle Projection'} ({unit})
        </h3>

        <div className="mt-3 grid max-w-md grid-cols-2 gap-2 text-center text-xs">
          {isFirstAngle ? (
            <>
              <div className="rounded-lg border border-sky-500/40 bg-sky-500/10 p-3 font-medium text-sky-200">
                Front View (Elevation)
              </div>
              <div className="rounded-lg border border-slate-700 bg-slate-950 p-3 font-medium text-slate-300">
                Left-Side View
              </div>
              <div className="rounded-lg border border-slate-700 bg-slate-950 p-3 font-medium text-slate-300">
                Top View (Plan)
              </div>
              <div className="rounded-lg border border-dashed border-slate-800 p-3 text-slate-500">
                Title Block & Symbol
              </div>
            </>
          ) : (
            <>
              <div className="rounded-lg border border-slate-700 bg-slate-950 p-3 font-medium text-slate-300">
                Top View (Plan)
              </div>
              <div className="rounded-lg border border-dashed border-slate-800 p-3 text-slate-500">
                Title Block & Symbol
              </div>
              <div className="rounded-lg border border-sky-500/40 bg-sky-500/10 p-3 font-medium text-sky-200">
                Front View (Elevation)
              </div>
              <div className="rounded-lg border border-slate-700 bg-slate-950 p-3 font-medium text-slate-300">
                Right-Side View
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
