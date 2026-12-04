import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { clampContrastPercent, clampCropBox, rotateCropBox, stepRotation } from '@/core/image';
import {
  buildSampleReferenceDrawing,
  getSampleDrawingById,
  type SampleDrawingId,
} from '@/core/samples';
import { createDefaultDrawingSpec, SHAPE_CATALOG } from '@/core/shapes';
import type {
  DrawingSpec,
  ProjectionStandard,
  ReferenceCropBox,
  ShapeId,
  ShapeParamsMap,
  Unit,
  ViewType,
  WorkflowStep,
} from '@/core/types';

export interface ReferenceImagePayload {
  dataUrl: string;
  fileName: string;
  width: number;
  height: number;
}

export interface ProjectStoreState {
  activeStep: WorkflowStep;
  activeSampleId: SampleDrawingId | null;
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
  setReferenceImage: (payload: ReferenceImagePayload) => void;
  clearReferenceImage: () => void;
  rotateReferenceImage: (delta?: 90 | -90) => void;
  setReferenceContrast: (contrastPercent: number) => void;
  setReferenceGrayscale: (grayscale: boolean) => void;
  setReferenceCrop: (view: ViewType, crop: ReferenceCropBox) => void;
  clearReferenceCrop: (view: ViewType) => void;
  loadSampleDrawing: (sampleId: SampleDrawingId) => void;
  resetProject: () => void;
}

const memoryStorage: StateStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

const safeStorage = createJSONStorage(() => {
  if (typeof window === 'undefined' || !window.localStorage) {
    return memoryStorage;
  }
  return {
    getItem: (name) => {
      try {
        return window.localStorage.getItem(name);
      } catch {
        return null;
      }
    },
    setItem: (name, value) => {
      try {
        window.localStorage.setItem(name, value);
      } catch {
        // Ignore QuotaExceededError on large base64 images; keep state in memory.
      }
    },
    removeItem: (name) => {
      try {
        window.localStorage.removeItem(name);
      } catch {
        // Ignore storage removal errors.
      }
    },
  };
});

export const useProjectStore = create<ProjectStoreState>()(
  persist(
    (set) => ({
      activeStep: 'shape',
      activeSampleId: null,
      spec: createDefaultDrawingSpec(),

      setActiveStep: (activeStep) => set({ activeStep }),

      setShapeId: (shapeId) =>
        set((state) => ({
          activeSampleId: null,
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
          activeSampleId: null,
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
          activeSampleId: null,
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

      setReferenceImage: (payload) =>
        set((state) => ({
          activeSampleId: null,
          spec: {
            ...state.spec,
            referenceDrawing: {
              dataUrl: payload.dataUrl,
              fileName: payload.fileName,
              width: payload.width,
              height: payload.height,
              rotationDeg: 0,
              contrastPercent: 100,
              grayscale: false,
              crops: {},
            },
          },
        })),

      clearReferenceImage: () =>
        set((state) => ({
          activeSampleId: null,
          spec: {
            ...state.spec,
            referenceDrawing: createDefaultDrawingSpec().referenceDrawing,
          },
        })),

      rotateReferenceImage: (delta = 90) =>
        set((state) => {
          const prev = state.spec.referenceDrawing;
          const nextRotation = stepRotation(prev.rotationDeg, delta);
          const nextCrops: Partial<Record<ViewType, ReferenceCropBox>> = {};
          for (const viewKey of ['front', 'top', 'side'] as const) {
            const box = prev.crops[viewKey];
            if (box) {
              nextCrops[viewKey] = rotateCropBox(box, delta);
            }
          }
          return {
            spec: {
              ...state.spec,
              referenceDrawing: {
                ...prev,
                rotationDeg: nextRotation,
                crops: nextCrops,
              },
            },
          };
        }),

      setReferenceContrast: (contrastPercent) =>
        set((state) => ({
          spec: {
            ...state.spec,
            referenceDrawing: {
              ...state.spec.referenceDrawing,
              contrastPercent: clampContrastPercent(contrastPercent),
            },
          },
        })),

      setReferenceGrayscale: (grayscale) =>
        set((state) => ({
          spec: {
            ...state.spec,
            referenceDrawing: {
              ...state.spec.referenceDrawing,
              grayscale,
            },
          },
        })),

      setReferenceCrop: (view, crop) =>
        set((state) => ({
          spec: {
            ...state.spec,
            referenceDrawing: {
              ...state.spec.referenceDrawing,
              crops: {
                ...state.spec.referenceDrawing.crops,
                [view]: clampCropBox(crop),
              },
            },
          },
        })),

      clearReferenceCrop: (view) =>
        set((state) => {
          const nextCrops = { ...state.spec.referenceDrawing.crops };
          delete nextCrops[view];
          return {
            spec: {
              ...state.spec,
              referenceDrawing: {
                ...state.spec.referenceDrawing,
                crops: nextCrops,
              },
            },
          };
        }),

      loadSampleDrawing: (sampleId) =>
        set((state) => {
          const sample = getSampleDrawingById(sampleId);
          return {
            activeSampleId: sample.id,
            spec: {
              ...state.spec,
              projectTitle: sample.title,
              unit: sample.unit,
              projectionStandard: sample.projectionStandard,
              shapeId: sample.shapeId,
              parametersConfirmed: true,
              paramsByShape: {
                ...state.spec.paramsByShape,
                [sample.shapeId]: { ...sample.params },
              },
              referenceDrawing: buildSampleReferenceDrawing(sample),
            },
          };
        }),

      resetProject: () =>
        set({
          activeStep: 'shape',
          activeSampleId: null,
          spec: createDefaultDrawingSpec(),
        }),
    }),
    {
      name: 'orthovision-3d-project-v1',
      storage: safeStorage,
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<ProjectStoreState> | undefined;
        if (!persisted?.spec) return currentState;
        const defaultSpec = createDefaultDrawingSpec();
        return {
          ...currentState,
          ...persisted,
          spec: {
            ...defaultSpec,
            ...persisted.spec,
            referenceDrawing: {
              ...defaultSpec.referenceDrawing,
              ...persisted.spec.referenceDrawing,
            },
          },
        };
      },
    },
  ),
);
