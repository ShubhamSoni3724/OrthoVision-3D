import { beforeEach, describe, expect, it } from 'vitest';
import {
  clampContrastPercent,
  clampCropBox,
  computeDownscaledDimensions,
  createCropBoxFromPoints,
  getRotatedDimensions,
  MAX_IMAGE_FILE_BYTES,
  normalizedCropToPixels,
  rotateCropBox,
  stepRotation,
  validateImageFile,
} from '@/core/image';
import { useProjectStore } from '@/store/useProjectStore';

describe('Milestone 4 Stage 2 — Image File Validation & Downscaling', () => {
  it('accepts valid PNG and JPEG files including mobile blank-MIME fallback', () => {
    expect(validateImageFile({ name: 'sheet.png', type: 'image/png', size: 1024 })).toEqual({
      valid: true,
      mimeType: 'image/png',
    });
    expect(validateImageFile({ name: 'photo.jpg', type: 'image/jpeg', size: 2048 })).toEqual({
      valid: true,
      mimeType: 'image/jpeg',
    });
    expect(validateImageFile({ name: 'scan.JPEG', type: '', size: 4096 })).toEqual({
      valid: true,
      mimeType: 'image/jpeg',
    });
  });

  it('rejects empty, oversized, and non-PNG/JPEG files with clear error codes', () => {
    const empty = validateImageFile({ name: 'empty.png', type: 'image/png', size: 0 });
    expect(empty.valid).toBe(false);
    if (!empty.valid) expect(empty.code).toBe('EMPTY_FILE');

    const tooBig = validateImageFile({
      name: 'huge.jpg',
      type: 'image/jpeg',
      size: MAX_IMAGE_FILE_BYTES + 1,
    });
    expect(tooBig.valid).toBe(false);
    if (!tooBig.valid) expect(tooBig.code).toBe('FILE_TOO_LARGE');

    for (const bad of [
      { name: 'vector.svg', type: 'image/svg+xml', size: 500 },
      { name: 'doc.pdf', type: 'application/pdf', size: 500 },
      { name: 'anim.webp', type: 'image/webp', size: 500 },
      { name: 'unknown', type: '', size: 500 },
    ]) {
      const res = validateImageFile(bad);
      expect(res.valid).toBe(false);
      if (!res.valid) expect(res.code).toBe('UNSUPPORTED_FORMAT');
    }
  });

  it('downscales oversized images proportionally while preserving smaller images', () => {
    expect(computeDownscaledDimensions(1200, 900, 1600)).toEqual({
      width: 1200,
      height: 900,
      wasDownscaled: false,
    });

    expect(computeDownscaledDimensions(4000, 3000, 1600)).toEqual({
      width: 1600,
      height: 1200,
      wasDownscaled: true,
    });

    expect(computeDownscaledDimensions(2400, 3200, 1600)).toEqual({
      width: 1200,
      height: 1600,
      wasDownscaled: true,
    });

    expect(() => computeDownscaledDimensions(0, 100)).toThrow();
  });
});

describe('Milestone 4 Stage 2 — Crop Coordinates, Rotation & Contrast Math', () => {
  it('clamps normalized crop boxes inside [0, 1] and handles reverse drags', () => {
    const reversed = createCropBoxFromPoints({ x: 0.75, y: 0.8 }, { x: 0.25, y: 0.2 });
    expect(reversed).toEqual({ x: 0.25, y: 0.2, width: 0.5, height: 0.6 });

    const outOfBounds = clampCropBox({ x: 0.9, y: -0.2, width: 0.5, height: 0.01 });
    expect(outOfBounds.x + outOfBounds.width).toBeLessThanOrEqual(1);
    expect(outOfBounds.y).toBe(0);
    expect(outOfBounds.height).toBeGreaterThanOrEqual(0.05);
  });

  it('converts normalized crops to accurate pixel bounds across rotated dimensions', () => {
    const rotated = getRotatedDimensions(1600, 1000, 90);
    expect(rotated).toEqual({ width: 1000, height: 1600 });

    const pixels = normalizedCropToPixels(
      { x: 0.1, y: 0.25, width: 0.5, height: 0.25 },
      rotated.width,
      rotated.height,
    );
    expect(pixels).toEqual({ sx: 100, sy: 400, sw: 500, sh: 400 });
  });

  it('rotates crop boxes cleanly through a full 360-degree cycle', () => {
    const original = { x: 0.1, y: 0.2, width: 0.3, height: 0.4 };
    let box = original;
    let deg: 0 | 90 | 180 | 270 = 0;

    for (let i = 0; i < 4; i++) {
      deg = stepRotation(deg, 90);
      box = rotateCropBox(box, 90);
    }

    expect(deg).toBe(0);
    expect(box.x).toBeCloseTo(original.x, 3);
    expect(box.y).toBeCloseTo(original.y, 3);
    expect(box.width).toBeCloseTo(original.width, 3);
    expect(box.height).toBeCloseTo(original.height, 3);
  });

  it('clamps contrast percentage safely between 50% and 200%', () => {
    expect(clampContrastPercent(10)).toBe(50);
    expect(clampContrastPercent(145.6)).toBe(146);
    expect(clampContrastPercent(350)).toBe(200);
    expect(clampContrastPercent(NaN)).toBe(100);
  });
});

describe('Milestone 4 Stage 2 — Reference Drawing Store State', () => {
  beforeEach(() => {
    useProjectStore.getState().resetProject();
  });

  it('stores uploaded image metadata, crops per view, rotation, contrast, and clears cleanly', () => {
    const store = useProjectStore.getState();

    store.setReferenceImage({
      dataUrl: 'data:image/png;base64,AAA',
      fileName: 'drawing.png',
      width: 1200,
      height: 800,
    });

    store.setReferenceCrop('front', { x: 0.1, y: 0.1, width: 0.4, height: 0.3 });
    store.setReferenceCrop('top', { x: 0.1, y: 0.5, width: 0.4, height: 0.3 });
    store.setReferenceContrast(160);
    store.setReferenceGrayscale(true);
    store.rotateReferenceImage(90);

    const updated = useProjectStore.getState().spec.referenceDrawing;
    expect(updated.fileName).toBe('drawing.png');
    expect(updated.rotationDeg).toBe(90);
    expect(updated.contrastPercent).toBe(160);
    expect(updated.grayscale).toBe(true);
    expect(updated.crops.front).toEqual({ x: 0.6, y: 0.1, width: 0.3, height: 0.4 });
    expect(updated.crops.side).toBeUndefined();

    useProjectStore.getState().clearReferenceCrop('top');
    expect(useProjectStore.getState().spec.referenceDrawing.crops.top).toBeUndefined();

    useProjectStore.getState().clearReferenceImage();
    const cleared = useProjectStore.getState().spec.referenceDrawing;
    expect(cleared.dataUrl).toBeNull();
    expect(cleared.crops).toEqual({});
    expect(cleared.rotationDeg).toBe(0);
    expect(cleared.contrastPercent).toBe(100);
  });
});
