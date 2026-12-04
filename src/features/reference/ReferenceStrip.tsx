import { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import type { ViewType } from '@/core/types';
import { useProjectStore } from '@/store/useProjectStore';
import { drawTransformedImageToCanvas, renderCroppedViewDataUrl } from './imageProcessor';

const VIEW_LABELS: Record<ViewType, string> = {
  front: 'Front Reference',
  top: 'Top Reference',
  side: 'Side Reference',
};

/**
 * Compact side-by-side strip displayed inside Step 2 (Dimensions) when the user has
 * uploaded a reference drawing, letting them read dimensions off their cropped views.
 */
export function ReferenceStrip() {
  const refDrawing = useProjectStore((s) => s.spec.referenceDrawing);
  const setActiveStep = useProjectStore((s) => s.setActiveStep);
  const [thumbs, setThumbs] = useState<Partial<Record<ViewType, string>>>({});
  const [transformedFull, setTransformedFull] = useState<string | null>(null);

  useEffect(() => {
    if (!refDrawing.dataUrl) {
      setThumbs({});
      setTransformedFull(null);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      const canvas = document.createElement('canvas');
      drawTransformedImageToCanvas(img, canvas, {
        rotationDeg: refDrawing.rotationDeg,
        contrastPercent: refDrawing.contrastPercent,
        grayscale: refDrawing.grayscale,
      });

      const nextThumbs: Partial<Record<ViewType, string>> = {};
      for (const view of ['front', 'top', 'side'] as const) {
        const box = refDrawing.crops[view];
        if (box) {
          const url = renderCroppedViewDataUrl(canvas, box);
          if (url) nextThumbs[view] = url;
        }
      }
      setThumbs(nextThumbs);
      setTransformedFull(canvas.toDataURL('image/png'));
    };
    img.src = refDrawing.dataUrl;

    return () => {
      cancelled = true;
    };
  }, [
    refDrawing.dataUrl,
    refDrawing.rotationDeg,
    refDrawing.contrastPercent,
    refDrawing.grayscale,
    refDrawing.crops,
  ]);

  if (!refDrawing.dataUrl) {
    return null;
  }

  const hasAnyCrop = Boolean(thumbs.front || thumbs.top || thumbs.side);

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
          <ImageIcon className="h-4 w-4 text-sky-400" aria-hidden="true" />
          <span>Your Uploaded Reference Drawing ({refDrawing.fileName})</span>
        </div>
        <button
          type="button"
          onClick={() => setActiveStep('shape')}
          className="text-[11px] font-medium text-sky-300 hover:text-sky-200"
        >
          Adjust Crops in Step 1
        </button>
      </div>

      {hasAnyCrop ? (
        <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
          {(['front', 'top', 'side'] as const).map((view) => {
            const url = thumbs[view];
            return (
              <div
                key={view}
                className="rounded-lg border border-slate-800 bg-slate-950/70 p-2 text-center"
              >
                <p className="text-[11px] font-semibold text-slate-300">{VIEW_LABELS[view]}</p>
                {url ? (
                  <div className="mt-1.5 flex h-24 items-center justify-center overflow-hidden rounded bg-white/95 p-1">
                    <img
                      src={url}
                      alt={VIEW_LABELS[view]}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                ) : (
                  <p className="mt-2 py-6 text-[11px] text-slate-500">Not cropped</p>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        transformedFull && (
          <div className="mt-3 flex max-h-48 items-center justify-center overflow-hidden rounded-lg border border-slate-800 bg-white/95 p-2">
            <img
              src={transformedFull}
              alt="Full reference drawing"
              className="max-h-44 max-w-full object-contain"
            />
          </div>
        )
      )}
    </div>
  );
}
