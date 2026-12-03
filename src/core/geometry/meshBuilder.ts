import type { BoundingBox3D, HoleAxis, IndexedMeshData, Point2D } from '@/core/types';

export type Vec3 = readonly [number, number, number];

const EPSILON = 1e-8;

function sub3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross3(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function normalize3(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]);
  if (len <= EPSILON) {
    return [0, 0, 1];
  }
  return [v[0] / len, v[1] / len, v[2] / len];
}

/**
 * Accumulates flat-shaded triangles with outward normals and computes the resulting
 * IndexedMeshData without depending on Three.js.
 */
export class MeshAccumulator {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly indices: number[] = [];

  addTriangle(a: Vec3, b: Vec3, c: Vec3): void {
    const ab = sub3(b, a);
    const ac = sub3(c, a);
    const n = normalize3(cross3(ab, ac));
    const baseIndex = this.positions.length / 3;

    this.positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    this.normals.push(n[0], n[1], n[2], n[0], n[1], n[2], n[0], n[1], n[2]);
    this.indices.push(baseIndex, baseIndex + 1, baseIndex + 2);
  }

  /** Adds a CCW quad `(a, b, c, d)` split into two triangles `(a, b, c)` and `(a, c, d)`. */
  addQuad(a: Vec3, b: Vec3, c: Vec3, d: Vec3): void {
    this.addTriangle(a, b, c);
    this.addTriangle(a, c, d);
  }

  build(expectedBoundingBox?: BoundingBox3D): IndexedMeshData {
    const positions = new Float32Array(this.positions);
    const normals = new Float32Array(this.normals);
    const indices = new Uint32Array(this.indices);

    let boundingBox = expectedBoundingBox;
    if (!boundingBox) {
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
      boundingBox = {
        width: maxX - minX,
        height: maxY - minY,
        depth: maxZ - minZ,
      };
    }

    return { positions, normals, indices, boundingBox };
  }
}

function signedPolygonArea(poly: readonly Point2D[]): number {
  let area2 = 0;
  for (let i = 0; i < poly.length; i++) {
    const curr = poly[i];
    const next = poly[(i + 1) % poly.length];
    area2 += curr.x * next.y - next.x * curr.y;
  }
  return area2 * 0.5;
}

function cross2D(a: Point2D, b: Point2D, c: Point2D): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

function pointInTriangle2D(p: Point2D, a: Point2D, b: Point2D, c: Point2D): boolean {
  const c1 = cross2D(a, b, p);
  const c2 = cross2D(b, c, p);
  const c3 = cross2D(c, a, p);
  return c1 >= -1e-9 && c2 >= -1e-9 && c3 >= -1e-9;
}

/**
 * Triangulates a simple (convex or non-convex) CCW 2D polygon using ear clipping.
 * Returns index triplets referencing `polygon`.
 */
export function triangulateSimplePolygonCCW(polygon: readonly Point2D[]): [number, number, number][] {
  if (polygon.length < 3) {
    throw new Error('Polygon must have at least 3 vertices to triangulate.');
  }

  const remaining = polygon.map((_, idx) => idx);
  const triangles: [number, number, number][] = [];

  let guard = 0;
  const maxIterations = polygon.length * polygon.length + 10;

  while (remaining.length > 3 && guard < maxIterations) {
    guard++;
    let earFound = false;

    for (let i = 0; i < remaining.length; i++) {
      const prevIdx = remaining[(i - 1 + remaining.length) % remaining.length];
      const currIdx = remaining[i];
      const nextIdx = remaining[(i + 1) % remaining.length];

      const a = polygon[prevIdx];
      const b = polygon[currIdx];
      const c = polygon[nextIdx];

      if (cross2D(a, b, c) <= 1e-9) {
        continue;
      }

      let containsOther = false;
      for (let j = 0; j < remaining.length; j++) {
        const testIdx = remaining[j];
        if (testIdx === prevIdx || testIdx === currIdx || testIdx === nextIdx) {
          continue;
        }
        if (pointInTriangle2D(polygon[testIdx], a, b, c)) {
          containsOther = true;
          break;
        }
      }

      if (!containsOther) {
        triangles.push([prevIdx, currIdx, nextIdx]);
        remaining.splice(i, 1);
        earFound = true;
        break;
      }
    }

    if (!earFound) {
      throw new Error('Failed to triangulate polygon: ensure vertices form a simple CCW loop.');
    }
  }

  if (remaining.length === 3) {
    triangles.push([remaining[0], remaining[1], remaining[2]]);
  }

  return triangles;
}

/**
 * Extrudes a simple 2D XY profile symmetrically along the Z axis (`[-depth/2, +depth/2]`)
 * into a closed, watertight 3D triangle mesh with outward normals.
 */
export function extrudeProfileZ(
  profileXY: readonly Point2D[],
  depth: number,
  expectedBoundingBox?: BoundingBox3D,
): IndexedMeshData {
  const ccwProfile = signedPolygonArea(profileXY) >= 0 ? [...profileXY] : [...profileXY].reverse();
  const triangles = triangulateSimplePolygonCCW(ccwProfile);
  const halfDepth = depth * 0.5;
  const mesh = new MeshAccumulator();

  // Front face (+Z, CCW when viewed from +Z)
  for (const [i0, i1, i2] of triangles) {
    const p0 = ccwProfile[i0];
    const p1 = ccwProfile[i1];
    const p2 = ccwProfile[i2];
    mesh.addTriangle([p0.x, p0.y, halfDepth], [p1.x, p1.y, halfDepth], [p2.x, p2.y, halfDepth]);
  }

  // Back face (-Z, reversed winding so normal points to -Z)
  for (const [i0, i1, i2] of triangles) {
    const p0 = ccwProfile[i0];
    const p1 = ccwProfile[i1];
    const p2 = ccwProfile[i2];
    mesh.addTriangle(
      [p0.x, p0.y, -halfDepth],
      [p2.x, p2.y, -halfDepth],
      [p1.x, p1.y, -halfDepth],
    );
  }

  // Side walls connecting -Z to +Z for each CCW edge (p0 -> p1)
  for (let i = 0; i < ccwProfile.length; i++) {
    const p0 = ccwProfile[i];
    const p1 = ccwProfile[(i + 1) % ccwProfile.length];
    mesh.addQuad(
      [p0.x, p0.y, -halfDepth],
      [p1.x, p1.y, -halfDepth],
      [p1.x, p1.y, halfDepth],
      [p0.x, p0.y, halfDepth],
    );
  }

  return mesh.build(expectedBoundingBox);
}

function intersectRayWithCenteredBox2D(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  halfU: number,
  halfV: number,
): Point2D {
  let tMin = Infinity;

  if (Math.abs(dx) > 1e-12) {
    const t = ((dx > 0 ? halfU : -halfU) - ox) / dx;
    if (t > 0 && t < tMin) {
      tMin = t;
    }
  }
  if (Math.abs(dy) > 1e-12) {
    const t = ((dy > 0 ? halfV : -halfV) - oy) / dy;
    if (t > 0 && t < tMin) {
      tMin = t;
    }
  }

  // Snap near-boundary values cleanly to exact corner coordinates when hitting corners.
  const rawX = ox + dx * tMin;
  const rawY = oy + dy * tMin;
  const x = Math.abs(Math.abs(rawX) - halfU) < 1e-7 ? Math.sign(rawX) * halfU : rawX;
  const y = Math.abs(Math.abs(rawY) - halfV) < 1e-7 ? Math.sign(rawY) * halfV : rawY;
  return { x, y };
}

function mapHoleLocalToWorld(
  u: number,
  v: number,
  w: number,
  axis: HoleAxis,
): Vec3 {
  switch (axis) {
    case 'front-back':
      // U -> +X, V -> +Y, W -> +Z (det = +1)
      return [u, v, w];
    case 'top-bottom':
      // U -> +X, V -> +Z, W -> -Y (det = +1)
      return [u, -w, v];
    case 'left-right':
      // U -> +Z, V -> +Y, W -> -X (det = +1)
      return [-w, v, u];
  }
}

/**
 * Builds a watertight rectangular block pierced by a through-hole.
 * Note: The 3D triangle mesh represents the hole bore as a polygonal approximation
 * (`segments = 64` by default), not a mathematically exact circular cylinder.
 * Outer-corner ray angles are injected so all 4 outer box corners stay sharp.
 */
export function buildBoxWithThroughHole(params: {
  length: number;
  height: number;
  depth: number;
  holeDiameter: number;
  holeOffsetX: number;
  holeOffsetY: number;
  holeAxis: HoleAxis;
  segments?: number;
}): IndexedMeshData {
  const { length, height, depth, holeDiameter, holeOffsetX, holeOffsetY, holeAxis } = params;
  const segments = params.segments ?? 64;
  const radius = holeDiameter * 0.5;

  let spanU: number;
  let spanV: number;
  let spanW: number;

  switch (holeAxis) {
    case 'front-back':
      spanU = length;
      spanV = height;
      spanW = depth;
      break;
    case 'top-bottom':
      spanU = length;
      spanV = depth;
      spanW = height;
      break;
    case 'left-right':
      spanU = depth;
      spanV = height;
      spanW = length;
      break;
  }

  const halfU = spanU * 0.5;
  const halfV = spanV * 0.5;
  const halfW = spanW * 0.5;

  const corners: Point2D[] = [
    { x: halfU, y: halfV },
    { x: -halfU, y: halfV },
    { x: -halfU, y: -halfV },
    { x: halfU, y: -halfV },
  ];

  const rawAngles: number[] = [];
  for (let i = 0; i < segments; i++) {
    rawAngles.push((2 * Math.PI * i) / segments);
  }
  for (const corner of corners) {
    const angle = Math.atan2(corner.y - holeOffsetY, corner.x - holeOffsetX);
    rawAngles.push(angle < 0 ? angle + 2 * Math.PI : angle);
  }

  rawAngles.sort((a, b) => a - b);

  // Deduplicate near-identical angles (keeping exact corner angles when close).
  const angles: number[] = [];
  for (const angle of rawAngles) {
    if (angles.length === 0 || angle - angles[angles.length - 1] > 1e-4) {
      angles.push(angle);
    }
  }
  if (angles.length > 1 && 2 * Math.PI - angles[angles.length - 1] + angles[0] <= 1e-4) {
    angles.pop();
  }

  const innerRing: Point2D[] = [];
  const outerRing: Point2D[] = [];

  for (const angle of angles) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    innerRing.push({
      x: holeOffsetX + radius * cos,
      y: holeOffsetY + radius * sin,
    });
    outerRing.push(intersectRayWithCenteredBox2D(holeOffsetX, holeOffsetY, cos, sin, halfU, halfV));
  }

  const mesh = new MeshAccumulator();
  const count = angles.length;

  for (let i = 0; i < count; i++) {
    const next = (i + 1) % count;
    const in0 = innerRing[i];
    const in1 = innerRing[next];
    const out0 = outerRing[i];
    const out1 = outerRing[next];

    // +W cap (outward normal +W)
    mesh.addQuad(
      mapHoleLocalToWorld(in0.x, in0.y, halfW, holeAxis),
      mapHoleLocalToWorld(out0.x, out0.y, halfW, holeAxis),
      mapHoleLocalToWorld(out1.x, out1.y, halfW, holeAxis),
      mapHoleLocalToWorld(in1.x, in1.y, halfW, holeAxis),
    );

    // -W cap (outward normal -W)
    mesh.addQuad(
      mapHoleLocalToWorld(in0.x, in0.y, -halfW, holeAxis),
      mapHoleLocalToWorld(in1.x, in1.y, -halfW, holeAxis),
      mapHoleLocalToWorld(out1.x, out1.y, -halfW, holeAxis),
      mapHoleLocalToWorld(out0.x, out0.y, -halfW, holeAxis),
    );

    // Outer box face strip
    mesh.addQuad(
      mapHoleLocalToWorld(out0.x, out0.y, -halfW, holeAxis),
      mapHoleLocalToWorld(out1.x, out1.y, -halfW, holeAxis),
      mapHoleLocalToWorld(out1.x, out1.y, halfW, holeAxis),
      mapHoleLocalToWorld(out0.x, out0.y, halfW, holeAxis),
    );

    // Inner polygonal bore wall (64-segment approximation by default; normals point inward)
    mesh.addQuad(
      mapHoleLocalToWorld(in1.x, in1.y, -halfW, holeAxis),
      mapHoleLocalToWorld(in0.x, in0.y, -halfW, holeAxis),
      mapHoleLocalToWorld(in0.x, in0.y, halfW, holeAxis),
      mapHoleLocalToWorld(in1.x, in1.y, halfW, holeAxis),
    );
  }

  return mesh.build({ width: length, height, depth });
}
