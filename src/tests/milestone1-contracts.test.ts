import { beforeEach, describe, expect, it } from 'vitest';
import {
  createDefaultDrawingSpec,
  createDefaultParamsByShape,
  SHAPE_CATALOG,
  SHAPE_LIST,
} from '@/core/shapes';
import type { ShapeId } from '@/core/types';
import { useProjectStore } from '@/store/useProjectStore';

describe('Milestone 1 — Core Contracts & Shape Catalog', () => {
  it('exposes exactly the four approved MVP parametric shape families', () => {
    const ids = SHAPE_LIST.map((shape) => shape.id);
    expect(ids).toEqual(['stepped-block', 'hole-block', 'inclined-wedge', 'l-bracket']);
  });

  it('defaults to First-Angle projection and mm units', () => {
    const spec = createDefaultDrawingSpec();
    expect(spec.projectionStandard).toBe('first-angle');
    expect(spec.unit).toBe('mm');
    expect(spec.shapeId).toBe('stepped-block');
    expect(spec.parametersConfirmed).toBe(false);
  });

  it('provides matching field schemas for every default parameter key of each shape', () => {
    for (const shapeId of Object.keys(SHAPE_CATALOG) as ShapeId[]) {
      const meta = SHAPE_CATALOG[shapeId];
      const fieldKeys = meta.fields.map((f) => f.key).sort();
      const paramKeys = Object.keys(meta.defaultParams).sort();
      expect(fieldKeys).toEqual(paramKeys);
    }
  });

  it('returns independent copies of default shape parameters', () => {
    const first = createDefaultParamsByShape();
    const second = createDefaultParamsByShape();
    first['stepped-block'].length = 999;
    expect(second['stepped-block'].length).not.toBe(999);
  });
});

describe('Milestone 1 — Project Store State Transitions', () => {
  beforeEach(() => {
    useProjectStore.getState().resetProject();
  });

  it('switches projection standard between first-angle and third-angle', () => {
    const store = useProjectStore.getState();
    expect(store.spec.projectionStandard).toBe('first-angle');

    store.setProjectionStandard('third-angle');
    expect(useProjectStore.getState().spec.projectionStandard).toBe('third-angle');
  });

  it('resets parametersConfirmed when shape or parameter changes', () => {
    const store = useProjectStore.getState();
    store.setParametersConfirmed(true);
    expect(useProjectStore.getState().spec.parametersConfirmed).toBe(true);

    store.updateShapeParam('stepped-block', 'length', 100);
    expect(useProjectStore.getState().spec.parametersConfirmed).toBe(false);
    expect(useProjectStore.getState().spec.paramsByShape['stepped-block'].length).toBe(100);

    store.setParametersConfirmed(true);
    store.setShapeId('l-bracket');
    expect(useProjectStore.getState().spec.parametersConfirmed).toBe(false);
    expect(useProjectStore.getState().spec.shapeId).toBe('l-bracket');
  });

  it('restores default parameters for a single shape when resetShapeParams is called', () => {
    const store = useProjectStore.getState();
    store.updateShapeParam('inclined-wedge', 'baseLength', 150);
    expect(useProjectStore.getState().spec.paramsByShape['inclined-wedge'].baseLength).toBe(150);

    store.resetShapeParams('inclined-wedge');
    expect(useProjectStore.getState().spec.paramsByShape['inclined-wedge'].baseLength).toBe(
      SHAPE_CATALOG['inclined-wedge'].defaultParams.baseLength,
    );
  });
});
