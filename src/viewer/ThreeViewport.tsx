import { useEffect, useRef, useState } from 'react';
import { Grid3x3, Layers, RotateCcw, Box } from 'lucide-react';
import type { IndexedMeshData, ProjectionStandard } from '@/core/types';
import type { CameraPreset } from './meshAdapter';
import { ViewportController } from './ViewportController';

interface ThreeViewportProps {
  meshData: IndexedMeshData;
  shapeId: string;
  projectionStandard: ProjectionStandard;
}

export function ThreeViewport({
  meshData,
  shapeId,
  projectionStandard,
}: ThreeViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<ViewportController | null>(null);
  const prevShapeRef = useRef<string>(shapeId);

  const [activePreset, setActivePreset] = useState<CameraPreset>('iso');
  const [showEdges, setShowEdges] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [webglError, setWebglError] = useState<string | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    try {
      const controller = new ViewportController(container, {
        showEdges: true,
        wireframe: false,
        showGrid: true,
        initialPreset: 'iso',
      });
      controllerRef.current = controller;
      setWebglError(null);

      return () => {
        controller.dispose();
        controllerRef.current = null;
      };
    } catch (err) {
      setWebglError(
        err instanceof Error ? err.message : 'WebGL context could not be initialized.',
      );
      return undefined;
    }
  }, []);

  useEffect(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    const shapeChanged = prevShapeRef.current !== shapeId;
    prevShapeRef.current = shapeId;
    controller.setMesh(meshData, shapeChanged);
    if (shapeChanged) {
      setActivePreset('iso');
    }
  }, [meshData, shapeId]);

  useEffect(() => {
    controllerRef.current?.setShowEdges(showEdges);
  }, [showEdges]);

  useEffect(() => {
    controllerRef.current?.setWireframe(wireframe);
  }, [wireframe]);

  useEffect(() => {
    controllerRef.current?.setShowGrid(showGrid);
  }, [showGrid]);

  const handlePreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    controllerRef.current?.setCameraPreset(preset);
  };

  const presets: { id: CameraPreset; label: string }[] = [
    { id: 'iso', label: 'Iso' },
    { id: 'front', label: 'Front' },
    { id: 'top', label: 'Top' },
    projectionStandard === 'first-angle'
      ? { id: 'side-left', label: 'Left Side' }
      : { id: 'side-right', label: 'Right Side' },
  ];

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/75 p-2">
        <div role="group" aria-label="3D camera presets" className="flex flex-wrap gap-1">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handlePreset(preset.id)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                activePreset === preset.id
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-950/70 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowEdges((v) => !v)}
            aria-pressed={showEdges}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              showEdges
                ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
                : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Box className="h-3.5 w-3.5" aria-hidden="true" />
            Edges
          </button>

          <button
            type="button"
            onClick={() => setWireframe((v) => !v)}
            aria-pressed={wireframe}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              wireframe
                ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
                : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            Wireframe
          </button>

          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            aria-pressed={showGrid}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              showGrid
                ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
                : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Grid3x3 className="h-3.5 w-3.5" aria-hidden="true" />
            Grid
          </button>

          <button
            type="button"
            onClick={() => handlePreset('iso')}
            title="Reset isometric camera"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      {webglError ? (
        <div
          role="alert"
          className="flex h-72 items-center justify-center rounded-xl border border-rose-500/40 bg-rose-950/30 p-6 text-center text-xs text-rose-200 sm:h-96"
        >
          Unable to initialize 3D WebGL viewport: {webglError}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
          <div
            ref={containerRef}
            data-testid="three-viewport-canvas"
            className="h-72 w-full sm:h-96"
          />
          <div className="border-t border-slate-800/80 bg-slate-950/90 px-3 py-1.5 text-[11px] text-slate-400">
            Drag to orbit · Scroll / pinch to zoom · Right-drag / two-finger to pan
          </div>
        </div>
      )}
    </div>
  );
}
