import { AlertTriangle, ArrowRight, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import {
  buildValidatedShapeGeometry,
  hasBlockingErrors,
} from '@/core/geometry';
import { SHAPE_CATALOG } from '@/core/shapes';
import type { ShapeParamsMap, Unit, ValidationIssue } from '@/core/types';
import { ReferenceStrip } from '@/features/reference/ReferenceStrip';
import { useProjectStore } from '@/store/useProjectStore';

export function DimensionsStep() {
  const spec = useProjectStore((s) => s.spec);
  const setUnit = useProjectStore((s) => s.setUnit);
  const updateShapeParam = useProjectStore((s) => s.updateShapeParam);
  const resetShapeParams = useProjectStore((s) => s.resetShapeParams);
  const setParametersConfirmed = useProjectStore((s) => s.setParametersConfirmed);
  const setActiveStep = useProjectStore((s) => s.setActiveStep);

  const shapeMeta = SHAPE_CATALOG[spec.shapeId];
  const typedParams = spec.paramsByShape[spec.shapeId];
  const activeParams = typedParams as unknown as Record<string, number | string>;

  const geometryResult = buildValidatedShapeGeometry(spec.shapeId, typedParams, spec.unit);
  const issues = geometryResult.issues;
  const blocked = hasBlockingErrors(issues);

  const issuesByField = new Map<string, ValidationIssue[]>();
  for (const issue of issues) {
    const list = issuesByField.get(issue.field) ?? [];
    list.push(issue);
    issuesByField.set(issue.field, list);
  }

  const handleUnitChange = (unit: Unit) => {
    setUnit(unit);
  };

  return (
    <section className="space-y-5">
      <ReferenceStrip />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Dimensions — {shapeMeta.name}
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Enter and confirm exact dimensions. All geometry is normalized internally to millimetres
            (mm) and validated before mesh generation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Measurement unit"
            className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5"
          >
            {(['mm', 'cm'] as const).map((unitOption) => (
              <button
                key={unitOption}
                type="button"
                onClick={() => handleUnitChange(unitOption)}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                  spec.unit === unitOption
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {unitOption}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => resetShapeParams(spec.shapeId)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        {shapeMeta.fields.map((field) => {
          const currentValue = activeParams[field.key];
          const inputId = `param-${spec.shapeId}-${field.key}`;
          const fieldIssues = issuesByField.get(field.key) ?? [];
          const hasError = fieldIssues.some((i) => i.severity === 'error');
          const hasWarning = !hasError && fieldIssues.some((i) => i.severity === 'warning');

          const cardBorder = hasError
            ? 'border-rose-500/70 bg-rose-950/20'
            : hasWarning
              ? 'border-amber-500/60 bg-amber-950/15'
              : 'border-slate-800 bg-slate-900/65';

          return (
            <div key={field.key} className={`rounded-xl border p-3.5 ${cardBorder}`}>
              <label htmlFor={inputId} className="block text-xs font-semibold text-slate-200">
                {field.label}
                {field.unitAware ? ` (${spec.unit})` : ''}
              </label>
              <p className="mt-0.5 text-[11px] text-slate-400">{field.description}</p>

              {field.kind === 'select' && field.options ? (
                <select
                  id={inputId}
                  value={String(currentValue)}
                  onChange={(e) =>
                    updateShapeParam(
                      spec.shapeId,
                      field.key as keyof ShapeParamsMap[typeof spec.shapeId],
                      e.target.value as never,
                    )
                  }
                  className="mt-2.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
                >
                  {field.options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={inputId}
                  type="number"
                  min={field.min}
                  step={field.step ?? 1}
                  value={Number(currentValue)}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    updateShapeParam(
                      spec.shapeId,
                      field.key as keyof ShapeParamsMap[typeof spec.shapeId],
                      (Number.isFinite(parsed) ? parsed : 0) as never,
                    );
                  }}
                  className="mt-2.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
                />
              )}

              {fieldIssues.map((issue) => (
                <p
                  key={issue.code}
                  className={`mt-2 flex items-start gap-1.5 text-[11px] ${
                    issue.severity === 'error' ? 'text-rose-300' : 'text-amber-300'
                  }`}
                >
                  {issue.severity === 'error' ? (
                    <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{issue.message}</span>
                </p>
              ))}
            </div>
          );
        })}
      </div>

      {geometryResult.ok ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/25 px-3.5 py-2.5 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <span>
            Valid geometry ({geometryResult.mesh.boundingBox.width} ×{' '}
            {geometryResult.mesh.boundingBox.height} × {geometryResult.mesh.boundingBox.depth} mm,{' '}
            {geometryResult.mesh.indices.length / 3} triangles).
          </span>
        </div>
      ) : (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/30 px-3.5 py-2.5 text-xs text-rose-200"
        >
          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
          <span>
            Fix the highlighted dimension error(s) above before confirming parameters and generating
            geometry.
          </span>
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-4 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-300">
          <input
            type="checkbox"
            disabled={blocked}
            checked={spec.parametersConfirmed && !blocked}
            onChange={(e) => setParametersConfirmed(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-600 bg-slate-950 text-sky-500 disabled:opacity-40"
          />
          <span>I confirm these validated dimensions match my intended engineering shape.</span>
        </label>

        <button
          type="button"
          disabled={blocked}
          onClick={() => {
            setParametersConfirmed(true);
            setActiveStep('inspect');
          }}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
        >
          Confirm & Inspect Geometry
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
