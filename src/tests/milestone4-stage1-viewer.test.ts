import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildValidatedShapeGeometry } from '@/core/geometry';
import { SHAPE_CATALOG } from '@/core/shapes';
import type { ShapeId } from '@/core/types';
import {
  computeCameraPresetPose,
  createThreeGeometryFromMeshData,
  type CameraPreset,
} from '@/viewer/meshAdapter';

describe('Milestone 4 Stage 1 — Three.js Geometry Adapter', () => {
  const shapeIds: ShapeId[] = ['stepped-block', 'hole-block', 'inclined-wedge', 'l-bracket'];

  it('converts IndexedMeshData for all four shapes into valid Three.js BufferGeometry and EdgesGeometry', () => {
    for (const shapeId of shapeIds) {
      const result = buildValidatedShapeGeometry(
        shapeId,
        SHAPE_CATALOG[shapeId].defaultParams as never,
        'mm',
      );
      expect(result.ok).toBe(true);
      if (!result.ok) continue;

      const { surfaceGeometry, edgesGeometry } = createThreeGeometryFromMeshData(result.mesh);

      const posAttr = surfaceGeometry.getAttribute('position');
      const normAttr = surfaceGeometry.getAttribute('normal');
      const indexAttr = surfaceGeometry.getIndex();

      expect(posAttr.count).toBe(result.mesh.positions.length / 3);
      expect(normAttr.count).toBe(result.mesh.normals.length / 3);
      expect(indexAttr?.count).toBe(result.mesh.indices.length);

      expect(surfaceGeometry.boundingBox).not.toBeNull();
      const size = new THREE.Vector3();
      surfaceGeometry.boundingBox!.getSize(size);
      expect(size.x).toBeCloseTo(result.mesh.boundingBox.width, 3);
      expect(size.y).toBeCloseTo(result.mesh.boundingBox.height, 3);
      expect(size.z).toBeCloseTo(result.mesh.boundingBox.depth, 3);

      const edgePos = edgesGeometry.getAttribute('position');
      expect(edgePos.count).toBeGreaterThan(0);

      surfaceGeometry.dispose();
      edgesGeometry.dispose();
    }
  });

  it('suppresses smooth 64-segment internal bore seams in EdgesGeometry while preserving hole rims', () => {
    const result = buildValidatedShapeGeometry(
      'hole-block',
      SHAPE_CATALOG['hole-block'].defaultParams,
      'mm',
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const { surfaceGeometry, edgesGeometry } = createThreeGeometryFromMeshData(result.mesh, 25);
    const fineEdges = new THREE.EdgesGeometry(surfaceGeometry, 1);

    const threshold25Segments = edgesGeometry.getAttribute('position').count / 2;
    const threshold1Segments = fineEdges.getAttribute('position').count / 2;

    // 25° threshold preserves sharp box corners + two circular bore rims while
    // suppressing the ~5.6° polygonal bore seams (which appear at a 1° threshold).
    expect(threshold25Segments).toBeGreaterThan(100);
    expect(threshold25Segments).toBeLessThan(threshold1Segments);

    fineEdges.dispose();
    surfaceGeometry.dispose();
    edgesGeometry.dispose();
  });

  it('keeps Three.js geometry synchronized with cm-to-mm normalization', () => {
    const res = buildValidatedShapeGeometry(
      'stepped-block',
      { length: 8, height: 5, depth: 4, stepLength: 3.5, stepHeight: 2 },
      'cm',
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const { surfaceGeometry, edgesGeometry } = createThreeGeometryFromMeshData(res.mesh);
    const size = new THREE.Vector3();
    surfaceGeometry.boundingBox!.getSize(size);

    expect(size.x).toBeCloseTo(80, 3);
    expect(size.y).toBeCloseTo(50, 3);
    expect(size.z).toBeCloseTo(40, 3);

    surfaceGeometry.dispose();
    edgesGeometry.dispose();
  });
});

describe('Milestone 4 Stage 1 — Camera Presets', () => {
  it('computes aligned orthogonal and isometric camera poses scaled to the bounding box', () => {
    const box = { width: 80, height: 50, depth: 40 };
    const presets: CameraPreset[] = ['iso', 'front', 'top', 'side-left', 'side-right'];

    for (const preset of presets) {
      const pose = computeCameraPresetPose(preset, box);
      expect(pose.target).toEqual([0, 0, 0]);
      expect(pose.distance).toBeGreaterThan(100);
      const len = Math.hypot(pose.position[0], pose.position[1], pose.position[2]);
      expect(len).toBeCloseTo(pose.distance, 3);
    }

    const front = computeCameraPresetPose('front', box);
    expect(front.position[0]).toBe(0);
    expect(front.position[1]).toBe(0);
    expect(front.position[2]).toBeGreaterThan(0);

    const top = computeCameraPresetPose('top', box);
    expect(top.position[0]).toBe(0);
    expect(top.position[1]).toBeGreaterThan(0);
    expect(top.position[2]).toBe(0);
    expect(top.up).toEqual([0, 0, -1]);

    const left = computeCameraPresetPose('side-left', box);
    expect(left.position[0]).toBeLessThan(0);
    const right = computeCameraPresetPose('side-right', box);
    expect(right.position[0]).toBeGreaterThan(0);
  });
});
