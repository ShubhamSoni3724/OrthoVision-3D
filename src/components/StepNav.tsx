import { Box, CheckCircle2, FileSpreadsheet, Ruler, Shapes } from 'lucide-react';
import type { WorkflowStep } from '@/core/types';

interface StepItem {
  id: WorkflowStep;
  stepNumber: number;
  label: string;
  shortLabel: string;
  icon: typeof Shapes;
}

const STEPS: StepItem[] = [
  { id: 'shape', stepNumber: 1, label: '1. Select Shape', shortLabel: 'Shape', icon: Shapes },
  {
    id: 'dimensions',
    stepNumber: 2,
    label: '2. Dimensions',
    shortLabel: 'Dims',
    icon: Ruler,
  },
  { id: 'inspect', stepNumber: 3, label: '3. 3D Model', shortLabel: '3D', icon: Box },
  {
    id: 'projections',
    stepNumber: 4,
    label: '4. 2D & Export',
    shortLabel: '2D Sheet',
    icon: FileSpreadsheet,
  },
];

interface StepNavProps {
  activeStep: WorkflowStep;
  parametersConfirmed: boolean;
  onSelectStep: (step: WorkflowStep) => void;
}

export function StepNav({ activeStep, parametersConfirmed, onSelectStep }: StepNavProps) {
  return (
    <nav aria-label="Workflow steps" className="grid grid-cols-4 gap-1.5 sm:gap-2">
      {STEPS.map((step) => {
        const Icon = step.icon;
        const isActive = activeStep === step.id;
        const showConfirmed = step.id === 'dimensions' && parametersConfirmed;

        return (
          <button
            key={step.id}
            type="button"
            onClick={() => onSelectStep(step.id)}
            aria-current={isActive ? 'step' : undefined}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-center transition sm:flex-row sm:gap-2 sm:px-3 ${
              isActive
                ? 'border-sky-400 bg-sky-500/15 text-sky-200 shadow-sm'
                : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700 hover:text-slate-200'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="text-[11px] font-medium sm:hidden">{step.shortLabel}</span>
            <span className="hidden text-xs font-medium sm:inline">{step.label}</span>
            {showConfirmed && (
              <CheckCircle2
                className="hidden h-3.5 w-3.5 text-emerald-400 sm:inline"
                aria-label="Parameters confirmed"
              />
            )}
          </button>
        );
      })}
    </nav>
  );
}
