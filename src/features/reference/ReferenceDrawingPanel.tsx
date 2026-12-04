import { useEffect, useMemo, useRef, useState, type ChangeEvent, type PointerEvent } from 'react';
import {
  Contrast,
  Crop,
  ImagePlus,
  RotateCcw,
  RotateCw,
  Trash2,
  XCircle,
} from 'lucide-react';
import { createCropBoxFromPoints, getRotatedDimensions } from '@/core/image';
import type { Point2D, ReferenceCropBox, ViewType } from '@/core/types';
import { useProjectStore } from '@/store/useProjectStore';
import {
  drawTransformedImageToCanvas,
  loadAndNormalizeImageFile,
  renderCroppedViewDataUrl,
} from './imageProcessor';

const VIEW_STYLES: Record<
  ViewType,
  { label: string; badgeClass: string; borderColor: string; fillColor: string }
> = {
  front: {
    label: 'Front View',
    badgeClass: 'bg-sky-500 text-slate-950',
    borderColor: '#38bdf8',
    fillColor: 'rgba(56, 189, 248, 0.16)',
  },
  top: {
    label: 'Top View',
    badgeClass: 'bg-emerald-400 text-slate-950',
    borderColor: '#34d399',
    fillColor: 'rgba(52, 211, 153, 0.16)',
  },
  side: {
    label: 'Side View',
    badgeClass: 'bg-amber-400 text-slate-950',
    borderColor: '#fbbf24',
    fillColor: 'rgba(251, 191, 36, 0.16)',
  },
};

export function ReferenceDrawingPanel() {
  const refDrawing = useProjectStore((s) => s.spec.referenceDrawing);
  const setReferenceImage = useProjectStore((s) => s.setReferenceImage);
  const clearReferenceImage = useProjectStore((s) => s.clearReferenceImage);
  const rotateReferenceImage = useProjectStore((s) => s.rotateReferenceImage);
  const setReferenceContrast = useProjectStore((s) => s.setReferenceContrast);
  const setReferenceGrayscale = useProjectStore((s) => s.setReferenceGrayscale);
  const setReferenceCrop = useProjectStore((s) => s.setReferenceCrop);
  const clearReferenceCrop = useProjectStore((s) => s.clearReferenceCrop);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const decodedImageRef = useRef<HTMLImageElement | null>(null);
  const dragStartRef = useRef<Point2D | null>(null);

  const [isOpen, setIsOpen] = useState(() => Boolean(refDrawing.dataUrl));
  const [activeView, setActiveView] = useState<ViewType>('front');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [draftCrop, setDraftCrop] = useState<ReferenceCropBox | null>(null);
  const [cropThumbnails, setCropThumbnails] = useState<Partial<Record<ViewType, string>>>({});
  const [imageReadyTick, setImageReadyTick] = useState(0);

  // Decode persisted dataUrl whenever referenceDrawing.dataUrl changes.
  useEffect(() => {
    if (!refDrawing.dataUrl) {
      decodedImageRef.current = null;
      setCropThumbnails({});
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      decodedImageRef.current = img;
      setImageReadyTick((t) => t + 1);
    };
    img.src = refDrawing.dataUrl;
    return () => {
      cancelled = true;
    };
  }, [refDrawing.dataUrl]);

  // Redraw transformed canvas + regenerate view thumbnails whenever rotation, contrast, grayscale, or crops update.
  useEffect(() => {
    const img = decodedImageRef.current;
    const canvas = previewCanvasRef.current;
    if (!img || !canvas || !refDrawing.dataUrl) return;

    drawTransformedImageToCanvas(img, canvas, {
      rotationDeg: refDrawing.rotationDeg,
      contrastPercent: refDrawing.contrastPercent,
      grayscale: refDrawing.grayscale,
    });

    const nextThumbs: Partial<Record<ViewType, string>> = {};
    for (const view of ['front', 'top', 'side'] as const) {
      const box = refDrawing.crops[view];
      if (box) {
        const thumb = renderCroppedViewDataUrl(canvas, box);
        if (thumb) nextThumbs[view] = thumb;
      }
    }
    setCropThumbnails(nextThumbs);
  }, [
    imageReadyTick,
    refDrawing.dataUrl,
    refDrawing.rotationDeg,
    refDrawing.contrastPercent,
    refDrawing.grayscale,
    refDrawing.crops,
  ]);

  const rotatedAspect = useMemo(() => {
    if (!refDrawing.width || !refDrawing.height) return 4 / 3;
    const rotated = getRotatedDimensions(
      refDrawing.width,
      refDrawing.height,
      refDrawing.rotationDeg,
    );
    return rotated.width / rotated.height;
  }, [refDrawing.width, refDrawing.height, refDrawing.rotationDeg]);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadError(null);
    setUploadNotice(null);
    setIsLoading(true);

    const processed = await loadAndNormalizeImageFile(file);
    setIsLoading(false);

    if (!processed.ok) {
      setUploadError(processed.message);
      return;
    }

    setReferenceImage({
      dataUrl: processed.dataUrl,
      fileName: processed.fileName,
      width: processed.width,
      height: processed.height,
    });
    setIsOpen(true);

    if (processed.wasDownscaled) {
      setUploadNotice(
        `Resized from ${processed.originalWidth}×${processed.originalHeight} to ${processed.width}×${processed.height} px for smooth client-side performance.`,
      );
    } else {
      setUploadNotice(
        `Loaded ${processed.fileName} (${processed.width}×${processed.height} px) locally in your browser.`,
      );
    }
  };

  const toNormalizedPoint = (event: PointerEvent<HTMLDivElement>): Point2D => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / Math.max(rect.width, 1);
    const y = (event.clientY - rect.top) / Math.max(rect.height, 1);
    return {
      x: Math.min(1, Math.max(0, x)),
      y: Math.min(1, Math.max(0, y)),
    };
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!refDrawing.dataUrl) return;
    event.preventDefault();
    window.getSelection()?.removeAllRanges();
    event.currentTarget.setPointerCapture(event.pointerId);
    const p = toNormalizedPoint(event);
    dragStartRef.current = p;
    setDraftCrop(createCropBoxFromPoints(p, p));
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const p = toNormalizedPoint(event);
    setDraftCrop(createCropBoxFromPoints(dragStartRef.current, p));
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const p = toNormalizedPoint(event);
    const finalBox = createCropBoxFromPoints(dragStartRef.current, p);
    dragStartRef.current = null;
    setDraftCrop(null);
    setReferenceCrop(activeView, finalBox);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-white">
            Reference Drawing Input (Optional)
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Upload a PNG or JPEG photo of your drawing, adjust contrast, and crop Front, Top, and
            Side views for easy reference. Nothing leaves your browser.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-600 hover:text-white"
        >
          {isOpen ? 'Hide Upload Panel' : refDrawing.dataUrl ? 'Show Drawing Organizer' : 'Upload Drawing'}
        </button>
      </div>

      {isOpen && (
        <div className="mt-4 space-y-4 border-t border-slate-800 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,.png,.jpg,.jpeg"
              onChange={handleFileChange}
              aria-label="Upload PNG or JPEG reference drawing"
              className="hidden"
            />
            <button
              type="button"
              disabled={isLoading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60"
            >
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              {isLoading
                ? 'Processing...'
                : refDrawing.dataUrl
                  ? 'Replace PNG / JPEG'
                  : 'Upload PNG / JPEG'}
            </button>

            {refDrawing.dataUrl && (
              <button
                type="button"
                onClick={() => {
                  clearReferenceImage();
                  setUploadNotice(null);
                  setUploadError(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-rose-300 hover:border-rose-500/50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Remove Image
              </button>
            )}
          </div>

          {uploadError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200"
            >
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{uploadError}</span>
            </div>
          )}

          {uploadNotice && (
            <p className="rounded-lg border border-sky-500/30 bg-sky-950/30 px-3 py-2 text-[11px] text-sky-200">
              {uploadNotice}
            </p>
          )}

          {refDrawing.dataUrl && (
            <div className="space-y-4">
              {/* Image Transform Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => rotateReferenceImage(-90)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-medium text-slate-200 hover:border-slate-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Rotate -90°
                  </button>
                  <button
                    type="button"
                    onClick={() => rotateReferenceImage(90)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-medium text-slate-200 hover:border-slate-700"
                  >
                    <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Rotate +90°
                  </button>
                  <button
                    type="button"
                    aria-pressed={refDrawing.grayscale}
                    onClick={() => setReferenceGrayscale(!refDrawing.grayscale)}
                    className={`rounded-lg border px-2.5 py-1.5 font-medium transition ${
                      refDrawing.grayscale
                        ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
                        : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    Grayscale
                  </button>
                </div>

                <label className="flex items-center gap-2 text-slate-300">
                  <Contrast className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span>Contrast ({refDrawing.contrastPercent}%)</span>
                  <input
                    type="range"
                    min={50}
                    max={200}
                    step={5}
                    value={refDrawing.contrastPercent}
                    onChange={(e) => setReferenceContrast(Number(e.target.value))}
                    className="w-24 accent-sky-400 sm:w-32"
                  />
                </label>
              </div>

              {/* Active View Selector for Cropping */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                    <Crop className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                    Select a view, then drag on the image to crop & assign:
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setReferenceCrop(activeView, { x: 0, y: 0, width: 1, height: 1 })
                    }
                    className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-white"
                  >
                    Assign Full Image to {VIEW_STYLES[activeView].label}
                  </button>
                </div>

                <div role="group" aria-label="View to crop" className="grid grid-cols-3 gap-2">
                  {(['front', 'top', 'side'] as const).map((view) => {
                    const active = activeView === view;
                    const assigned = Boolean(refDrawing.crops[view]);
                    return (
                      <button
                        key={view}
                        type="button"
                        onClick={() => setActiveView(view)}
                        aria-pressed={active}
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          active
                            ? 'border-sky-400 bg-sky-500/15 text-white'
                            : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                        }`}
                      >
                        {VIEW_STYLES[view].label}
                        <span className="ml-1.5 text-[10px] font-normal text-slate-400">
                          {assigned ? '✓' : ''}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Interactive Drag-to-Crop Viewport */}
              <div className="flex justify-center rounded-xl border border-slate-800 bg-slate-950 p-2">
                <div
                  role="application"
                  aria-label={`Drag to crop ${VIEW_STYLES[activeView].label}`}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  style={{ aspectRatio: `${rotatedAspect}` }}
                  className="relative w-full max-w-xl cursor-crosshair select-none overflow-hidden rounded-lg touch-none"
                >
                  <canvas
                    ref={previewCanvasRef}
                    className="pointer-events-none block h-full w-full select-none object-contain"
                  />

                  {(['front', 'top', 'side'] as const).map((view) => {
                    const box = view === activeView && draftCrop ? draftCrop : refDrawing.crops[view];
                    if (!box) return null;
                    const styleMeta = VIEW_STYLES[view];

                    return (
                      <div
                        key={view}
                        style={{
                          left: `${box.x * 100}%`,
                          top: `${box.y * 100}%`,
                          width: `${box.width * 100}%`,
                          height: `${box.height * 100}%`,
                          borderColor: styleMeta.borderColor,
                          backgroundColor: styleMeta.fillColor,
                        }}
                        className="pointer-events-none absolute border-2"
                      >
                        <span
                          className={`inline-block px-1.5 py-0.5 text-[10px] font-bold ${styleMeta.badgeClass}`}
                        >
                          {view.toUpperCase()}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Organized Front / Top / Side Cropped Thumbnails */}
              <div className="grid gap-3 sm:grid-cols-3">
                {(['front', 'top', 'side'] as const).map((view) => {
                  const thumb = cropThumbnails[view];
                  const box = refDrawing.crops[view];
                  return (
                    <div
                      key={view}
                      className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/75 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-200">
                          {VIEW_STYLES[view].label}
                        </span>
                        {box && (
                          <button
                            type="button"
                            onClick={() => clearReferenceCrop(view)}
                            className="text-[11px] text-slate-400 hover:text-rose-300"
                          >
                            Clear
                          </button>
                        )}
                      </div>

                      {thumb ? (
                        <div className="mt-2 flex h-28 items-center justify-center overflow-hidden rounded-lg border border-slate-800 bg-white/95 p-1">
                          <img
                            src={thumb}
                            alt={`Cropped ${VIEW_STYLES[view].label}`}
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>
                      ) : (
                        <div className="mt-2 flex h-28 items-center justify-center rounded-lg border border-dashed border-slate-800 text-center text-[11px] text-slate-500">
                          Not cropped yet (optional)
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
