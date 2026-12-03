import { Box } from 'lucide-react';
import { SHAPE_CATALOG } from '@/core/shapes';
import { useProjectStore } from '@/store/useProjectStore';

export function InspectStep() {
  const spec = useProjectStore((s) => s.spec);
  const setActiveStep = useProjectStore((s) => s.setActiveStep);

  const shapeMeta = SHAPE_CATALOG[spec.shapeId];
  const params = spec.paramsByShape[spec.shapeId];

  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-amber-500/30 bg-amber-950/30 p-4">
        <div className="flex items-start gap-3">
          <Box className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-amber-100">
              3D Geometry & Interactive Viewport (Planned for Milestones 2 & 4)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-amber-200/85">
              Milestone 1 establishes the project scaffold and shared TypeScript contracts. The
              4-shape watertight mesh builders come in Milestone 2, and the Three.js interactive
              viewport attaches in Milestone 4.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          Current Confirmed Spec Contract ({shapeMeta.name})
        </h3>
        <pre className="mt-2.5 overflow-x-auto rounded-lg bg-slate-950 p-3 text-xs text-sky-300">
          {JSON.stringify(
            {
              shapeId: spec.shapeId,
              unit: spec.unit,
              projectionStandard: spec.projectionStandard,
              parametersConfirmed: spec.parametersConfirmed,
              params,
            },
            null,
            2,
          )}
        </pre>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => setActiveStep('projections')}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700"
          >
            Continue to 2D Projections Shell
          </button>
        </div>
      </div>
    </section>
  );
}
