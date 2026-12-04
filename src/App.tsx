import { useEffect } from 'react';
import { Compass, RotateCcw } from 'lucide-react';
import { AccuracyNotice } from '@/components/AccuracyNotice';
import { StepNav } from '@/components/StepNav';
import { DimensionsStep } from '@/features/dimensions/DimensionsStep';
import { InspectStep } from '@/features/inspect/InspectStep';
import { ProjectionsStep } from '@/features/projections/ProjectionsStep';
import { ShapeStep } from '@/features/shape/ShapeStep';
import { useProjectStore } from '@/store/useProjectStore';

export function App() {
  const activeStep = useProjectStore((s) => s.activeStep);
  const spec = useProjectStore((s) => s.spec);
  const setActiveStep = useProjectStore((s) => s.setActiveStep);
  const resetProject = useProjectStore((s) => s.resetProject);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeStep]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white sm:text-base">
                OrthoVision 3D
              </h1>
              <p className="text-[11px] text-slate-400">
                Engineering Graphics Workbench
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={resetProject}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Reset Project</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-5 px-4 py-5 pb-14">
        <StepNav
          activeStep={activeStep}
          parametersConfirmed={spec.parametersConfirmed}
          onSelectStep={setActiveStep}
        />

        <AccuracyNotice />

        <div className="rounded-2xl border border-slate-800/90 bg-slate-900/40 p-4 sm:p-6">
          {activeStep === 'shape' && <ShapeStep />}
          {activeStep === 'dimensions' && <DimensionsStep />}
          {activeStep === 'inspect' && <InspectStep />}
          {activeStep === 'projections' && <ProjectionsStep />}
        </div>
      </main>
    </div>
  );
}

export default App;
