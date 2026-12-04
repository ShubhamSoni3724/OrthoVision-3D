import {
  computeDownscaledDimensions,
  getRotatedDimensions,
  MAX_IMAGE_DIMENSION_PX,
  normalizedCropToPixels,
  validateImageFile,
  type RotationDegrees,
} from '@/core/image';
import type { ReferenceCropBox } from '@/core/types';

export interface ProcessedImageResult {
  ok: true;
  dataUrl: string;
  fileName: string;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  wasDownscaled: boolean;
}

export interface ProcessedImageError {
  ok: false;
  message: string;
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Could not decode image file. Make sure it is a valid PNG or JPEG.'));
    img.src = src;
  });
}

/**
 * Validates, decodes, and downscales a PNG/JPEG file completely client-side.
 * Never transmits image bytes outside the browser.
 */
export async function loadAndNormalizeImageFile(
  file: File,
): Promise<ProcessedImageResult | ProcessedImageError> {
  const validation = validateImageFile({
    name: file.name,
    type: file.type,
    size: file.size,
  });

  if (!validation.valid) {
    return { ok: false, message: validation.message };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(objectUrl);
    const originalWidth = img.naturalWidth || img.width;
    const originalHeight = img.naturalHeight || img.height;

    const scaled = computeDownscaledDimensions(
      originalWidth,
      originalHeight,
      MAX_IMAGE_DIMENSION_PX,
    );

    const canvas = document.createElement('canvas');
    canvas.width = scaled.width;
    canvas.height = scaled.height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { ok: false, message: 'Canvas 2D context is unavailable in this browser.' };
    }

    ctx.drawImage(img, 0, 0, scaled.width, scaled.height);
    const outputMime = validation.mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
    const dataUrl = canvas.toDataURL(outputMime, 0.9);

    return {
      ok: true,
      dataUrl,
      fileName: file.name,
      width: scaled.width,
      height: scaled.height,
      originalWidth,
      originalHeight,
      wasDownscaled: scaled.wasDownscaled,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Failed to load the selected image.',
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Draws a transformed (rotated + contrast/grayscale adjusted) image onto `canvas`.
 */
export function drawTransformedImageToCanvas(
  img: HTMLImageElement,
  canvas: HTMLCanvasElement,
  options: {
    rotationDeg: RotationDegrees;
    contrastPercent: number;
    grayscale: boolean;
  },
): { width: number; height: number } {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const rotated = getRotatedDimensions(srcW, srcH, options.rotationDeg);

  canvas.width = rotated.width;
  canvas.height = rotated.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return rotated;
  }

  ctx.save();
  ctx.clearRect(0, 0, rotated.width, rotated.height);
  const grayscaleFilter = options.grayscale ? 'grayscale(100%) ' : '';
  ctx.filter = `${grayscaleFilter}contrast(${options.contrastPercent}%)`;
  ctx.translate(rotated.width * 0.5, rotated.height * 0.5);
  ctx.rotate((options.rotationDeg * Math.PI) / 180);
  ctx.drawImage(img, -srcW * 0.5, -srcH * 0.5, srcW, srcH);
  ctx.restore();

  return rotated;
}

/**
 * Generates a cropped PNG data URL for a specific Front, Top, or Side reference box.
 */
export function renderCroppedViewDataUrl(
  sourceCanvas: HTMLCanvasElement,
  crop: ReferenceCropBox,
): string | null {
  if (sourceCanvas.width <= 0 || sourceCanvas.height <= 0) {
    return null;
  }
  const { sx, sy, sw, sh } = normalizedCropToPixels(
    crop,
    sourceCanvas.width,
    sourceCanvas.height,
  );
  const out = document.createElement('canvas');
  out.width = sw;
  out.height = sh;
  const ctx = out.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
  return out.toDataURL('image/png');
}
