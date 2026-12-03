import { Box, CheckCircle2, XCircle } from 'lucide-react';
import { buildValidatedShapeGeometry, inspectMeshIntegrity } from '@/core/geometry';
import { SHAPE_CATALOG } from '@/core/shapes';
import { useProjectStore } from '@/store/useProjectStore';

export function InspectStep() {
  const spec = useProjectStore((s) => s.spec);
  const setActiveStep = useProjectStore((s) => s.setActiveStep);

  const shapeMeta = SHAPE_CATALOG[spec.shapeId];
  const params = spec.paramsByShape[spec.shapeId];
  const result = buildValidatedShapeGeometry(spec.shapeId, params, spec.unit);
  const integrity = result.ok ? inspectMeshIntegrity(result.mesh) : null;

  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-amber-500/30 bg-amber-950/30 p-4">
        <div className="flex items-start gap-3">
          <Box className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-amber-100">
              Geometry Engine Active · Interactive 3D Viewport Planned for Milestone 4
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-amber-200/85">
              Milestone 2 now builds and verifies the watertight 3D mesh data in millimetres below.
              Interactive WebGL orbit/zoom inspection will render this mesh in Milestone 4.
            </p>
          </div>
        </div>
      </div>

      {result.ok && integrity ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 text-xs">
            <div className="flex items-center gap-2 font-semibold text-emerald-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              Watertight Mesh Verification ({shapeMeta.name})
            </div>
            <dl className="mt-3 space-y-1.5 text-slate-300">
              <div className="flex justify-between">
                <dt className="text-slate-400">Manifold / Watertight:</dt>
                <dd className="font-mono text-emerald-300">
                  {integrity.isWatertight ? 'Yes (0 open edges)' : 'No'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Triangles:</dt>
                <dd className="font-mono">{integrity.triangleCount}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Bounding Box (mm):</dt>
                <dd className="font-mono">
                  {integrity.computedBoundingBox.width.toFixed(1)} ×{' '}
                  {integrity.computedBoundingBox.height.toFixed(1)} ×{' '}
                  {integrity.computedBoundingBox.depth.toFixed(1)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Signed Volume (mm³):</dt>
                <dd className="font-mono">{integrity.signedVolume.toFixed(1)}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Normalized Parameters (mm)
            </h3>
            <pre className="mt-2.5 overflow-x-auto rounded-lg bg-slate-950 p-3 text-xs text-sky-300">
              {JSON.stringify(
                {
                  shapeId: spec.shapeId,
                  displayUnit: spec.unit,
                  projectionStandard: spec.projectionStandard,
                  parametersConfirmed: spec.parametersConfirmed,
                  paramsMm: result.paramsMm,
                },
                null,
                2,
              )}
            </pre>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-4 text-xs text-rose-200">
          <div className="flex items-center gap-2 font-semibold">
            <XCircle className="h-4 w-4 text-rose-400" aria-hidden="true" />
            Cannot build mesh: fix dimension validation errors in Step 2.
          </div>
        </div>
      )}

      <div className="flex justify-between">
        <button
          type="button"
          onClick={() => setActiveStep('dimensions')}
          className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
        >
          Back to Dimensions
        </button>
        <button
          type="button"
          onClick={() => setActiveStep('projections')}
          className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700"
        >
          Continue to 2D Projections Shell
        </button>
      </div>
    </section>
  );
}
