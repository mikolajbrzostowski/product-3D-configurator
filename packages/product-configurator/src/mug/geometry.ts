/**
 * Procedural mug geometry. Pure functions of a {@link MugProfile}; no React.
 *
 * Coordinate system: Y up, the mug stands on y = 0, centred on the Y axis. The handle sits on +X,
 * the printable area is centred on +Z (the front), the lathe seam is hidden at the back (−Z).
 */
import {
  BufferAttribute,
  CatmullRomCurve3,
  LatheGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three';
import type { MugProfile } from './profiles.js';

/** Tessellation settings. */
export interface MugDetail {
  /** Segments around the circumference. Default `96`. */
  radialSegments?: number;
  /** Samples along each wall. Default `40`. */
  wallSamples?: number;
  /** Samples per rounded corner (rim, foot, inner fillet). Default `10`. */
  cornerSamples?: number;
}

const DEFAULT_DETAIL: Required<MugDetail> = { radialSegments: 96, wallSamples: 40, cornerSamples: 10 };

/** Outer radius at absolute height `y`. */
export function outerRadiusAt(profile: MugProfile, y: number): number {
  return profile.radius(Math.min(1, Math.max(0, y / profile.height)));
}

/** Inner (cavity) radius at absolute height `y`. */
export function innerRadiusAt(profile: MugProfile, y: number): number {
  return outerRadiusAt(profile, y) - profile.wallThickness;
}

function arc(cx: number, cy: number, r: number, from: number, to: number, samples: number, skipFirst = true): Vector2[] {
  const pts: Vector2[] = [];
  for (let i = skipFirst ? 1 : 0; i <= samples; i++) {
    const a = from + ((to - from) * i) / samples;
    pts.push(new Vector2(cx + r * Math.cos(a), cy + r * Math.sin(a)));
  }
  return pts;
}

/**
 * The closed 2D outline (x = radius, y = height) revolved to form the body: base centre → foot
 * bevel → outer wall → rounded rim → inner wall → inner fillet → inner floor centre. Because the
 * outline goes up the outside and down the inside, the body is hollow with real wall thickness.
 */
export function buildBodyProfile(profile: MugProfile, detail: MugDetail = {}): Vector2[] {
  const { wallSamples, cornerSamples } = { ...DEFAULT_DETAIL, ...detail };
  const H = profile.height;
  const w = profile.wallThickness;
  const rimR = w / 2;
  const bevel = Math.min(0.003, H * 0.04);
  const fillet = Math.min(0.006, profile.baseThickness, (outerRadiusAt(profile, profile.baseThickness) - w) * 0.3);
  const R = (y: number) => outerRadiusAt(profile, y);

  const pts: Vector2[] = [new Vector2(0, 0), new Vector2(R(bevel) - bevel, 0)];
  // Foot bevel: quarter circle from the base to the outer wall.
  pts.push(...arc(R(bevel) - bevel, bevel, bevel, -Math.PI / 2, 0, cornerSamples));
  // Outer wall, upwards.
  const yTop = H - rimR;
  for (let i = 1; i <= wallSamples; i++) {
    const y = bevel + ((yTop - bevel) * i) / wallSamples;
    pts.push(new Vector2(R(y), y));
  }
  // Rim: half circle from the outer to the inner wall.
  pts.push(...arc(R(yTop) - rimR, yTop, rimR, 0, Math.PI, cornerSamples));
  // Inner wall, downwards.
  const yFloor = profile.baseThickness + fillet;
  for (let i = 1; i <= wallSamples; i++) {
    const y = yTop + ((yFloor - yTop) * i) / wallSamples;
    pts.push(new Vector2(R(y) - w, y));
  }
  // Inner fillet into the floor, then the floor to the axis.
  const ri = R(yFloor) - w;
  pts.push(...arc(ri - fillet, yFloor, fillet, 0, -Math.PI / 2, cornerSamples));
  pts.push(new Vector2(0, profile.baseThickness));
  return pts;
}

/** Cumulative arc length of a polyline, normalized to [0, 1]. */
export function normalizedArcLengths(points: readonly Vector2[]): number[] {
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    lengths.push(lengths[i - 1]! + points[i]!.distanceTo(points[i - 1]!));
  }
  const total = lengths[lengths.length - 1] || 1;
  return lengths.map((l) => l / total);
}

/** Replaces LatheGeometry's index-based V coordinate with an arc-length one (no texture stretching). */
function applyArcLengthV(geometry: LatheGeometry, points: readonly Vector2[], segments: number): void {
  const v = normalizedArcLengths(points);
  const uv = geometry.getAttribute('uv') as BufferAttribute;
  for (let i = 0; i <= segments; i++) {
    for (let j = 0; j < points.length; j++) uv.setY(i * points.length + j, v[j]!);
  }
  uv.needsUpdate = true;
}

/** The hollow mug body. U runs around the mug, V along the outline (outside then inside). */
export function createBodyGeometry(profile: MugProfile, detail: MugDetail = {}): BufferGeometry {
  const { radialSegments } = { ...DEFAULT_DETAIL, ...detail };
  const points = buildBodyProfile(profile, detail);
  // Start at the back (−Z) so the UV seam is hidden behind the mug.
  const geometry = new LatheGeometry(points, radialSegments, Math.PI, Math.PI * 2);
  applyArcLengthV(geometry, points, radialSegments);
  return geometry;
}

/** Control points of the handle centre line, in the XY plane on the +X side. */
export function handleCurvePoints(profile: MugProfile): Vector3[] {
  const { top, bottom, reach } = profile.handle;
  const H = profile.height;
  const yTop = top * H;
  const yBot = bottom * H;
  const yMid = (yTop + yBot) / 2;
  const rTop = outerRadiusAt(profile, yTop);
  const rBot = outerRadiusAt(profile, yBot);
  const rMax = Math.max(rTop, rBot, outerRadiusAt(profile, yMid));
  // Ends start inside the wall and leave it radially, so the open tube ends stay hidden.
  const embed = profile.wallThickness * 0.5;
  return [
    new Vector3(rTop - embed, yTop, 0),
    new Vector3(rTop + reach * 0.35, yTop + H * 0.01, 0),
    new Vector3(rMax + reach * 0.85, yTop - (yTop - yMid) * 0.25, 0),
    new Vector3(rMax + reach, yMid - (yTop - yBot) * 0.05, 0),
    new Vector3(rMax + reach * 0.75, yBot + (yMid - yBot) * 0.25, 0),
    new Vector3(rBot + reach * 0.3, yBot - H * 0.005, 0),
    new Vector3(rBot - embed, yBot, 0),
  ];
}

/** A rounded handle: a tube along a smooth curve, slightly flattened sideways. */
export function createHandleGeometry(profile: MugProfile, tubularSegments = 72, radialSegments = 20): BufferGeometry {
  const curve = new CatmullRomCurve3(handleCurvePoints(profile), false, 'centripetal');
  const geometry = new TubeGeometry(curve, tubularSegments, profile.handle.thickness, radialSegments, false);
  geometry.scale(1, 1, profile.handle.flatten ?? 0.75);
  geometry.computeVertexNormals();
  return geometry;
}

/** Physical size of the printable area: arc width and profile height, in metres. */
export function printAreaSize(profile: MugProfile): { width: number; height: number } {
  const { bottom, top, arc: arcAngle } = profile.printArea;
  const H = profile.height;
  const samples = 24;
  let height = 0;
  let radiusSum = 0;
  let prev = new Vector2(outerRadiusAt(profile, bottom * H), bottom * H);
  for (let i = 0; i <= samples; i++) {
    const y = (bottom + ((top - bottom) * i) / samples) * H;
    const p = new Vector2(outerRadiusAt(profile, y), y);
    if (i > 0) height += p.distanceTo(prev);
    radiusSum += p.x;
    prev = p;
  }
  return { width: arcAngle * (radiusSum / (samples + 1)), height };
}

/**
 * A thin band that follows the outer surface over the printable area, offset slightly outwards.
 * Its UVs span exactly [0, 1] × [0, 1] over the area (U left→right seen from the front, V bottom→top),
 * so a canvas texture mapped onto it wraps around the mug's curvature without distortion.
 */
export function createPrintBandGeometry(profile: MugProfile, offset = 0.00025, detail: MugDetail = {}): BufferGeometry {
  const { radialSegments, wallSamples } = { ...DEFAULT_DETAIL, ...detail };
  const { bottom, top, arc: arcAngle } = profile.printArea;
  const H = profile.height;
  const points: Vector2[] = [];
  for (let i = 0; i <= wallSamples; i++) {
    const y = (bottom + ((top - bottom) * i) / wallSamples) * H;
    points.push(new Vector2(outerRadiusAt(profile, y) + offset, y));
  }
  const segments = Math.max(8, Math.round((radialSegments * arcAngle) / (Math.PI * 2)) * 2);
  const geometry = new LatheGeometry(points, segments, -arcAngle / 2, arcAngle);
  applyArcLengthV(geometry, points, segments);
  return geometry;
}
