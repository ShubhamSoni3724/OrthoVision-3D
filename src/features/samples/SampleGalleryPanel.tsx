import { useState } from 'react';
import { BookOpen, Box, CheckCircle2, FileSpreadsheet, Ruler } from 'lucide-react';
import { SAMPLE_DRAWINGS, type SampleDrawingId } from '@/core/samples';
import { useProjectStore } from '@/store/useProjectStore';

export function SampleGalleryPanel() {
  const activeSampleId = useProjectStore((s) => s.activeSampleId);
  const loadSampleDrawing = useProjectStore((s) => s.loadSampleDrawing);
  const setActiveStep = useProjectStore((s) => s.setActiveStep);

  const [isOpen, setIsOpen] = useState(true);
  const [lastLoadedTitle, setLastLoadedTitle] = useState<string | null>(null);

  const handleLoadSample = (id: SampleDrawingId, title: string) => {
    loadSampleDrawing(id);
    setLastLoadedTitle(title);
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <BookOpen className="h-4 w-4 text-sky-400" aria-hidden="true" />
            Built-in Sample Engineering Drawings
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Load a ready-made First-Angle drawing (with Front, Top, and Side crops and verified
            millimetre dimensions) to explore the full 3D and 2D workflow immediately.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-600 hover:text-white"
        >
          {isOpen ? 'Hide Samples' : 'Browse 4 Samples'}
        </button>
      </div>

      {lastLoadedTitle && activeSampleId && (
        <div className="mt-3 flex flex-col gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-950/25 p-3 text-xs text-emerald-100 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
            <span>
              Loaded <strong>{lastLoadedTitle}</strong> — shape, First-Angle crops, and mm
              dimensions are populated.
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setActiveStep('dimensions')}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-950/60 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-900/60"
            >
              <Ruler className="h-3 w-3" aria-hidden="true" />
              Dimensions
            </button>
            <button
              type="button"
              onClick={() => setActiveStep('inspect')}
              className="inline-flex items-center gap-1 rounded-lg bg-sky-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-sky-400"
            >
              <Box className="h-3 w-3" aria-hidden="true" />
              Inspect 3D
            </button>
            <button
              type="button"
              onClick={() => setActiveStep('projections')}
              className="inline-flex items-center gap-1 rounded-lg border border-sky-400/50 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25"
            >
              <FileSpreadsheet className="h-3 w-3" aria-hidden="true" />
              2D Views
            </button>
          </div>
        </div>
      )}

      {isOpen && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {SAMPLE_DRAWINGS.map((sample) => {
            const isLoaded = activeSampleId === sample.id;
            return (
              <article
                key={sample.id}
                className={`flex flex-col justify-between rounded-xl border p-3 transition ${
                  isLoaded
                    ? 'border-emerald-400/80 bg-emerald-950/15'
                    : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="mb-2.5 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg border border-slate-800 bg-white p-1.5">
                    <img
                      src={sample.dataUrl}
                      alt={`${sample.title} First-Angle orthographic drawing preview`}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-semibold text-white">{sample.title}</h4>
                      <p className="text-[11px] font-medium text-sky-300">{sample.shapeName}</p>
                    </div>
                    <span className="rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                      First-Angle
                    </span>
                  </div>

                  <p className="mt-1.5 text-[11px] text-slate-400">{sample.summary}</p>
                  <p className="mt-1 font-mono text-[10px] text-slate-300">
                    {sample.dimensionsSummary}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleLoadSample(sample.id, sample.title)}
                  aria-pressed={isLoaded}
                  className={`mt-3 w-full rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    isLoaded
                      ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                      : 'bg-sky-500/15 text-sky-200 hover:bg-sky-500 hover:text-slate-950'
                  }`}
                >
                  {isLoaded ? 'Sample Loaded ✓' : 'Load Sample'}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
