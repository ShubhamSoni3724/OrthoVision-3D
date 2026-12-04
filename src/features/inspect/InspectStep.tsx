import { AlertTriangle, ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import { buildValidatedShapeGeometry, inspectMeshIntegrity } from '@/core/geometry';
import { SHAPE_CATALOG } from '@/core/shapes';
import { useProjectStore } from '@/store/useProjectStore';
import { ThreeViewport } from '@/viewer';

export function InspectStep() {
  const spec = useProjectStore((s) => s.spec);
  const setParametersConfirmed = useProjectStore((s) => s.setParametersConfirmed);
  const setActiveStep = useProjectStore((s) => s.setActiveStep);

  const shapeMeta = SHAPE_CATALOG[spec.shapeId];
  const params = spec.paramsByShape[spec.shapeId];
  const result = buildValidatedShapeGeometry(spec.shapeId, params, spec.unit);
  const integrity = result.ok ? inspectMeshIntegrity(result.mesh) : null;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Interactive 3D Model — {shapeMeta.name}
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Rendered directly from the validated millimetre-normalized geometry engine.
          </p>
        </div>

        {result.ok && !spec.parametersConfirmed && (
          <button
            type="button"
            onClick={() => setParametersConfirmed(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-950/40 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-900/40"
          >
            <AlertTriangle className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            Parameters unconfirmed — click to confirm
          </button>
        )}
      </div>

      {result.ok && integrity ? (
        <>
          <ThreeViewport
            meshData={result.mesh}
            shapeId={spec.shapeId}
            projectionStandard={spec.projectionStandard}
          />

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
                Synchronized Parameters (mm)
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
        </>
      ) : (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-4 text-xs text-rose-200">
          <div className="flex items-center gap-2 font-semibold">
            <XCircle className="h-4 w-4 text-rose-400" aria-hidden="true" />
            Cannot render 3D model: fix dimension validation errors in Step 2.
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
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
        >
          View 2D Projections
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
