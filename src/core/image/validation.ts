export const ALLOWED_IMAGE_MIME_TYPES = ['image/png', 'image/jpeg'] as const;
export type SupportedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export const MAX_IMAGE_FILE_BYTES = 15 * 1024 * 1024; // 15 MB
export const MAX_IMAGE_DIMENSION_PX = 1600;

export interface ImageFileDescriptor {
  name: string;
  type: string;
  size: number;
}

export type ImageFileValidationResult =
  | { valid: true; mimeType: SupportedImageMimeType }
  | { valid: false; code: 'EMPTY_FILE' | 'FILE_TOO_LARGE' | 'UNSUPPORTED_FORMAT'; message: string };

function inferMimeFromFileName(fileName: string): SupportedImageMimeType | null {
  const lower = fileName.trim().toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  return null;
}

/**
 * Validates that an uploaded reference drawing is a non-empty PNG or JPEG within
 * safe client-side memory limits.
 */
export function validateImageFile(file: ImageFileDescriptor): ImageFileValidationResult {
  if (file.size <= 0) {
    return {
      valid: false,
      code: 'EMPTY_FILE',
      message: 'The selected file is empty (0 bytes). Choose a valid PNG or JPEG image.',
    };
  }

  if (file.size > MAX_IMAGE_FILE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      code: 'FILE_TOO_LARGE',
      message: `Image is ${sizeMb} MB, which exceeds the 15 MB client-side limit. Try a smaller photo or screenshot.`,
    };
  }

  const normalizedType = file.type.trim().toLowerCase();
  if (normalizedType === 'image/png' || normalizedType === 'image/jpeg') {
    return { valid: true, mimeType: normalizedType };
  }
  if (normalizedType === 'image/jpg') {
    return { valid: true, mimeType: 'image/jpeg' };
  }

  // Some mobile pickers omit file.type; infer only when MIME is blank.
  if (normalizedType === '') {
    const inferred = inferMimeFromFileName(file.name);
    if (inferred) {
      return { valid: true, mimeType: inferred };
    }
  }

  return {
    valid: false,
    code: 'UNSUPPORTED_FORMAT',
    message: `"${file.name}" is not a supported format. Please upload a PNG (.png) or JPEG (.jpg / .jpeg) image.`,
  };
}

/**
 * Computes proportional downscaled pixel dimensions if either edge exceeds `maxDimension`.
 */
export function computeDownscaledDimensions(
  width: number,
  height: number,
  maxDimension: number = MAX_IMAGE_DIMENSION_PX,
): { width: number; height: number; wasDownscaled: boolean } {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error('Image dimensions must be positive finite numbers.');
  }
  if (maxDimension <= 0) {
    throw new Error('maxDimension must be positive.');
  }

  const longestEdge = Math.max(width, height);
  if (longestEdge <= maxDimension) {
    return {
      width: Math.round(width),
      height: Math.round(height),
      wasDownscaled: false,
    };
  }

  const scale = maxDimension / longestEdge;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
    wasDownscaled: true,
  };
}
