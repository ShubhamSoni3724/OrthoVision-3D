import { ArrowRight, Check } from 'lucide-react';
import { SHAPE_LIST } from '@/core/shapes';
import type { ProjectionStandard } from '@/core/types';
import { ReferenceDrawingPanel } from '@/features/reference/ReferenceDrawingPanel';
import { SampleGalleryPanel } from '@/features/samples/SampleGalleryPanel';
import { useProjectStore } from '@/store/useProjectStore';

export function ShapeStep() {
  const shapeId = useProjectStore((s) => s.spec.shapeId);
  const projectionStandard = useProjectStore((s) => s.spec.projectionStandard);
  const setShapeId = useProjectStore((s) => s.setShapeId);
  const setProjectionStandard = useProjectStore((s) => s.setProjectionStandard);
  const setActiveStep = useProjectStore((s) => s.setActiveStep);

  const standards: { value: ProjectionStandard; title: string; subtitle: string }[] = [
    {
      value: 'first-angle',
      title: 'First-Angle Projection (Default / ISO)',
      subtitle: 'Top view is drawn below Front view; Left-side view is drawn to the right.',
    },
    {
      value: 'third-angle',
      title: 'Third-Angle Projection (ANSI)',
      subtitle: 'Top view is drawn above Front view; Right-side view is drawn to the right.',
    },
  ];

  return (
    <section className="space-y-6">
      <SampleGalleryPanel />

      <ReferenceDrawingPanel />

      <div>
        <h2 className="text-lg font-semibold text-white">Choose a Parametric Shape Family</h2>
        <p className="mt-1 text-sm text-slate-400">
          MVP v1 focuses on four foundational first-year engineering graphics shapes so every 3D
          solid and 2D projection is geometrically reliable.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {SHAPE_LIST.map((shape) => {
          const isSelected = shape.id === shapeId;
          return (
            <button
              key={shape.id}
              type="button"
              onClick={() => setShapeId(shape.id)}
              aria-pressed={isSelected}
              className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                isSelected
                  ? 'border-sky-400 bg-sky-500/10 ring-1 ring-sky-400/50'
                  : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">{shape.name}</span>
                  {isSelected && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/20 px-2 py-0.5 text-[11px] font-medium text-sky-300">
                      <Check className="h-3 w-3" aria-hidden="true" />
                      Selected
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-slate-300">{shape.shortDescription}</p>
              </div>
              <p className="mt-3 text-[11px] text-slate-400">{shape.educationalFocus}</p>
            </button>
          );
        })}
      </div>

      <div className="space-y-2.5">
        <h3 className="text-sm font-semibold text-slate-200">Orthographic Projection Standard</h3>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {standards.map((item) => {
            const active = projectionStandard === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => setProjectionStandard(item.value)}
                aria-pressed={active}
                className={`rounded-xl border p-3.5 text-left transition ${
                  active
                    ? 'border-emerald-400/80 bg-emerald-500/10'
                    : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                }`}
              >
                <p className="text-xs font-semibold text-white">{item.title}</p>
                <p className="mt-1 text-[11px] text-slate-400">{item.subtitle}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setActiveStep('dimensions')}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
        >
          Continue to Dimensions
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
