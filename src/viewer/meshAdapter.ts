import * as THREE from 'three';
import type { BoundingBox3D, IndexedMeshData } from '@/core/types';

export type CameraPreset = 'iso' | 'front' | 'top' | 'side-left' | 'side-right';

export interface CameraPose {
  position: readonly [number, number, number];
  target: readonly [number, number, number];
  up: readonly [number, number, number];
  distance: number;
}

/**
 * Converts our pure TypeScript IndexedMeshData (millimetres) into a Three.js
 * BufferGeometry and crisp feature-edge LineSegments geometry.
 */
export function createThreeGeometryFromMeshData(
  meshData: IndexedMeshData,
  edgeThresholdDegrees = 25,
): {
  surfaceGeometry: THREE.BufferGeometry;
  edgesGeometry: THREE.EdgesGeometry;
} {
  const surfaceGeometry = new THREE.BufferGeometry();
  surfaceGeometry.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array(meshData.positions), 3),
  );
  surfaceGeometry.setAttribute(
    'normal',
    new THREE.BufferAttribute(new Float32Array(meshData.normals), 3),
  );
  surfaceGeometry.setIndex(new THREE.BufferAttribute(new Uint32Array(meshData.indices), 1));
  surfaceGeometry.computeBoundingBox();
  surfaceGeometry.computeBoundingSphere();

  const edgesGeometry = new THREE.EdgesGeometry(surfaceGeometry, edgeThresholdDegrees);
  return { surfaceGeometry, edgesGeometry };
}

/**
 * Computes deterministic camera position, target, and up-vector for standard
 * engineering inspection presets scaled to the object's bounding-box diagonal.
 */
export function computeCameraPresetPose(
  preset: CameraPreset,
  boundingBox: BoundingBox3D,
): CameraPose {
  const diag = Math.max(
    10,
    Math.hypot(boundingBox.width, boundingBox.height, boundingBox.depth),
  );
  const distance = diag * 1.95;

  switch (preset) {
    case 'front':
      return {
        position: [0, 0, distance],
        target: [0, 0, 0],
        up: [0, 1, 0],
        distance,
      };
    case 'top':
      return {
        // Looking straight down from +Y with -Z pointing up on screen (matches Top View).
        position: [0, distance, 0],
        target: [0, 0, 0],
        up: [0, 0, -1],
        distance,
      };
    case 'side-left':
      return {
        position: [-distance, 0, 0],
        target: [0, 0, 0],
        up: [0, 1, 0],
        distance,
      };
    case 'side-right':
      return {
        position: [distance, 0, 0],
        target: [0, 0, 0],
        up: [0, 1, 0],
        distance,
      };
    case 'iso':
    default: {
      const len = Math.hypot(1, 0.8, 1);
      return {
        position: [(1 / len) * distance, (0.8 / len) * distance, (1 / len) * distance],
        target: [0, 0, 0],
        up: [0, 1, 0],
        distance,
      };
    }
  }
}
