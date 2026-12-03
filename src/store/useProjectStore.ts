import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { createDefaultDrawingSpec, SHAPE_CATALOG } from '@/core/shapes';
import type {
  DrawingSpec,
  ProjectionStandard,
  ShapeId,
  ShapeParamsMap,
  Unit,
  WorkflowStep,
} from '@/core/types';

export interface ProjectStoreState {
  activeStep: WorkflowStep;
  spec: DrawingSpec;
  setActiveStep: (step: WorkflowStep) => void;
  setShapeId: (shapeId: ShapeId) => void;
  setProjectionStandard: (standard: ProjectionStandard) => void;
  setUnit: (unit: Unit) => void;
  setProjectMeta: (fields: Partial<Pick<DrawingSpec, 'projectTitle' | 'studentName'>>) => void;
  updateShapeParam: <K extends ShapeId>(
    shapeId: K,
    key: keyof ShapeParamsMap[K],
    value: ShapeParamsMap[K][keyof ShapeParamsMap[K]],
  ) => void;
  resetShapeParams: (shapeId: ShapeId) => void;
  setParametersConfirmed: (confirmed: boolean) => void;
  resetProject: () => void;
}

const memoryStorage: StateStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

const safeStorage = createJSONStorage(() =>
  typeof window !== 'undefined' && window.localStorage ? window.localStorage : memoryStorage,
);

export const useProjectStore = create<ProjectStoreState>()(
  persist(
    (set) => ({
      activeStep: 'shape',
      spec: createDefaultDrawingSpec(),

      setActiveStep: (activeStep) => set({ activeStep }),

      setShapeId: (shapeId) =>
        set((state) => ({
          spec: {
            ...state.spec,
            shapeId,
            parametersConfirmed: false,
          },
        })),

      setProjectionStandard: (projectionStandard) =>
        set((state) => ({
          spec: { ...state.spec, projectionStandard },
        })),

      setUnit: (unit) =>
        set((state) => ({
          spec: { ...state.spec, unit },
        })),

      setProjectMeta: (fields) =>
        set((state) => ({
          spec: { ...state.spec, ...fields },
        })),

      updateShapeParam: (shapeId, key, value) =>
        set((state) => ({
          spec: {
            ...state.spec,
            parametersConfirmed: false,
            paramsByShape: {
              ...state.spec.paramsByShape,
              [shapeId]: {
                ...state.spec.paramsByShape[shapeId],
                [key]: value,
              },
            },
          },
        })),

      resetShapeParams: (shapeId) =>
        set((state) => ({
          spec: {
            ...state.spec,
            parametersConfirmed: false,
            paramsByShape: {
              ...state.spec.paramsByShape,
              [shapeId]: { ...SHAPE_CATALOG[shapeId].defaultParams },
            },
          },
        })),

      setParametersConfirmed: (parametersConfirmed) =>
        set((state) => ({
          spec: { ...state.spec, parametersConfirmed },
        })),

      resetProject: () =>
        set({
          activeStep: 'shape',
          spec: createDefaultDrawingSpec(),
        }),
    }),
    {
      name: 'orthovision-3d-project-v1',
      storage: safeStorage,
    },
  ),
);
