import type { Point2D, ReferenceCropBox } from '@/core/types';

export const MIN_CROP_SIZE = 0.05;
export const MIN_CONTRAST_PERCENT = 50;
export const MAX_CONTRAST_PERCENT = 200;

export type RotationDegrees = 0 | 90 | 180 | 270;

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/** Clamps a normalized (0..1) crop box so it stays inside the image with at least `minSize`. */
export function clampCropBox(
  box: ReferenceCropBox,
  minSize: number = MIN_CROP_SIZE,
): ReferenceCropBox {
  const safeMin = Math.min(1, Math.max(0.01, minSize));
  const width = Math.min(1, Math.max(safeMin, Number.isFinite(box.width) ? box.width : safeMin));
  const height = Math.min(1, Math.max(safeMin, Number.isFinite(box.height) ? box.height : safeMin));
  const x = Math.min(1 - width, clamp01(box.x));
  const y = Math.min(1 - height, clamp01(box.y));

  return {
    x: Math.round(x * 10000) / 10000,
    y: Math.round(y * 10000) / 10000,
    width: Math.round(width * 10000) / 10000,
    height: Math.round(height * 10000) / 10000,
  };
}

/** Builds a clamped crop box from any two normalized drag corner points. */
export function createCropBoxFromPoints(
  start: Point2D,
  end: Point2D,
  minSize: number = MIN_CROP_SIZE,
): ReferenceCropBox {
  const sx = clamp01(start.x);
  const sy = clamp01(start.y);
  const ex = clamp01(end.x);
  const ey = clamp01(end.y);

  const left = Math.min(sx, ex);
  const top = Math.min(sy, ey);
  const rawW = Math.abs(ex - sx);
  const rawH = Math.abs(ey - sy);

  return clampCropBox({ x: left, y: top, width: rawW, height: rawH }, minSize);
}

/** Rotates clockwise (+90) or counter-clockwise (-90) while staying in 0 | 90 | 180 | 270. */
export function stepRotation(current: RotationDegrees, delta: 90 | -90): RotationDegrees {
  const next = (((current + delta) % 360) + 360) % 360;
  return next as RotationDegrees;
}

/** Rotates a normalized (0..1) crop box alongside a 90° clockwise or counter-clockwise image rotation. */
export function rotateCropBox(box: ReferenceCropBox, delta: 90 | -90): ReferenceCropBox {
  const clamped = clampCropBox(box);
  if (delta === 90) {
    return clampCropBox({
      x: 1 - (clamped.y + clamped.height),
      y: clamped.x,
      width: clamped.height,
      height: clamped.width,
    });
  }
  return clampCropBox({
    x: clamped.y,
    y: 1 - (clamped.x + clamped.width),
    width: clamped.height,
    height: clamped.width,
  });
}

/** Returns canvas dimensions after applying `rotationDeg` to an image of size `width x height`. */
export function getRotatedDimensions(
  width: number,
  height: number,
  rotationDeg: RotationDegrees,
): { width: number; height: number } {
  if (rotationDeg === 90 || rotationDeg === 270) {
    return { width: height, height: width };
  }
  return { width, height };
}

/** Converts a normalized (0..1) crop box into exact pixel bounds on a rotated image. */
export function normalizedCropToPixels(
  box: ReferenceCropBox,
  rotatedWidth: number,
  rotatedHeight: number,
): { sx: number; sy: number; sw: number; sh: number } {
  const clamped = clampCropBox(box);
  const sx = Math.min(rotatedWidth - 1, Math.max(0, Math.round(clamped.x * rotatedWidth)));
  const sy = Math.min(rotatedHeight - 1, Math.max(0, Math.round(clamped.y * rotatedHeight)));
  const sw = Math.min(rotatedWidth - sx, Math.max(1, Math.round(clamped.width * rotatedWidth)));
  const sh = Math.min(rotatedHeight - sy, Math.max(1, Math.round(clamped.height * rotatedHeight)));
  return { sx, sy, sw, sh };
}

/** Clamps contrast percentage into [50, 200]. */
export function clampContrastPercent(value: number): number {
  if (!Number.isFinite(value)) return 100;
  return Math.round(Math.min(MAX_CONTRAST_PERCENT, Math.max(MIN_CONTRAST_PERCENT, value)));
}
