import type { BoundingBox3D, IndexedMeshData } from '@/core/types';

export interface MeshIntegrityReport {
  isValid: boolean;
  isWatertight: boolean;
  triangleCount: number;
  signedVolume: number;
  degenerateTriangles: number;
  openBoundaryEdges: number;
  duplicateDirectedEdges: number;
  computedBoundingBox: BoundingBox3D;
  errors: string[];
}

function quantizeCoord(value: number): number {
  const scaled = Math.round(value * 10000);
  return scaled === 0 ? 0 : scaled;
}

function vertexKey(x: number, y: number, z: number): string {
  return `${quantizeCoord(x)},${quantizeCoord(y)},${quantizeCoord(z)}`;
}

/**
 * Verifies geometric integrity of an IndexedMeshData object:
 * finite coordinates, non-degenerate triangles, positive signed volume (outward CCW winding),
 * and closed spatial 2-manifold edge pairing (every half-edge has an opposite twin).
 */
export function inspectMeshIntegrity(mesh: IndexedMeshData): MeshIntegrityReport {
  const errors: string[] = [];
  const { positions, normals, indices } = mesh;

  if (positions.length === 0 || positions.length % 3 !== 0) {
    errors.push('Positions buffer must be a non-empty multiple of 3.');
  }
  if (normals.length !== positions.length) {
    errors.push('Normals buffer length must equal positions buffer length.');
  }
  if (indices.length === 0 || indices.length % 3 !== 0) {
    errors.push('Indices buffer must be a non-empty multiple of 3.');
  }

  const vertexCount = positions.length / 3;

  for (let i = 0; i < positions.length; i++) {
    if (!Number.isFinite(positions[i]) || !Number.isFinite(normals[i])) {
      errors.push('Mesh contains non-finite vertex position or normal.');
      break;
    }
  }

  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (let i = 0; i < positions.length; i += 3) {
    minX = Math.min(minX, positions[i]);
    maxX = Math.max(maxX, positions[i]);
    minY = Math.min(minY, positions[i + 1]);
    maxY = Math.max(maxY, positions[i + 1]);
    minZ = Math.min(minZ, positions[i + 2]);
    maxZ = Math.max(maxZ, positions[i + 2]);
  }

  const computedBoundingBox: BoundingBox3D =
    vertexCount > 0
      ? { width: maxX - minX, height: maxY - minY, depth: maxZ - minZ }
      : { width: 0, height: 0, depth: 0 };

  let signedVolume = 0;
  let degenerateTriangles = 0;
  const directedEdges = new Map<string, number>();

  const triangleCount = Math.floor(indices.length / 3);
  for (let t = 0; t < triangleCount; t++) {
    const i0 = indices[t * 3];
    const i1 = indices[t * 3 + 1];
    const i2 = indices[t * 3 + 2];

    if (i0 >= vertexCount || i1 >= vertexCount || i2 >= vertexCount) {
      errors.push(`Triangle ${t} references out-of-range vertex index.`);
      continue;
    }

    const ax = positions[i0 * 3];
    const ay = positions[i0 * 3 + 1];
    const az = positions[i0 * 3 + 2];
    const bx = positions[i1 * 3];
    const by = positions[i1 * 3 + 1];
    const bz = positions[i1 * 3 + 2];
    const cx = positions[i2 * 3];
    const cy = positions[i2 * 3 + 1];
    const cz = positions[i2 * 3 + 2];

    const abx = bx - ax;
    const aby = by - ay;
    const abz = bz - az;
    const acx = cx - ax;
    const acy = cy - ay;
    const acz = cz - az;

    const crossX = aby * acz - abz * acy;
    const crossY = abz * acx - abx * acz;
    const crossZ = abx * acy - aby * acx;
    const doubleArea = Math.hypot(crossX, crossY, crossZ);

    if (doubleArea <= 1e-6) {
      degenerateTriangles++;
    }

    // Divergence theorem: 6 * V = sum(v0 . (v1 x v2))
    const v1CrossV2X = by * cz - bz * cy;
    const v1CrossV2Y = bz * cx - bx * cz;
    const v1CrossV2Z = bx * cy - by * cx;
    signedVolume += (ax * v1CrossV2X + ay * v1CrossV2Y + az * v1CrossV2Z) / 6;

    const k0 = vertexKey(ax, ay, az);
    const k1 = vertexKey(bx, by, bz);
    const k2 = vertexKey(cx, cy, cz);

    const edges: [string, string][] = [
      [k0, k1],
      [k1, k2],
      [k2, k0],
    ];

    for (const [u, v] of edges) {
      const edgeKey = `${u}->${v}`;
      directedEdges.set(edgeKey, (directedEdges.get(edgeKey) ?? 0) + 1);
    }
  }

  let openBoundaryEdges = 0;
  let duplicateDirectedEdges = 0;

  for (const [edgeKey, count] of directedEdges.entries()) {
    if (count !== 1) {
      duplicateDirectedEdges++;
    }
    const [u, v] = edgeKey.split('->');
    const twinKey = `${v}->${u}`;
    if (!directedEdges.has(twinKey)) {
      openBoundaryEdges++;
    }
  }

  if (degenerateTriangles > 0) {
    errors.push(`Found ${degenerateTriangles} degenerate zero-area triangle(s).`);
  }
  if (signedVolume <= 0) {
    errors.push(`Signed volume must be positive; got ${signedVolume.toFixed(4)}.`);
  }
  if (openBoundaryEdges > 0) {
    errors.push(`Mesh is not closed: found ${openBoundaryEdges} open boundary half-edge(s).`);
  }
  if (duplicateDirectedEdges > 0) {
    errors.push(`Found ${duplicateDirectedEdges} duplicate non-manifold half-edge(s).`);
  }

  const isWatertight = openBoundaryEdges === 0 && duplicateDirectedEdges === 0 && signedVolume > 0;

  return {
    isValid: errors.length === 0,
    isWatertight,
    triangleCount,
    signedVolume,
    degenerateTriangles,
    openBoundaryEdges,
    duplicateDirectedEdges,
    computedBoundingBox,
    errors,
  };
}
