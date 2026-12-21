import { describe, expect, it } from 'vitest';
import { Vector3, type BufferGeometry } from 'three';
import {
  buildBodyProfile,
  createBodyGeometry,
  createHandleGeometry,
  createPrintBandGeometry,
  handleCurvePoints,
  innerRadiusAt,
  normalizedArcLengths,
  outerRadiusAt,
  printAreaSize,
} from './geometry.js';
import { defaultMugProfiles } from './profiles.js';

function attr(geometry: BufferGeometry, name: string) {
  return geometry.getAttribute(name);
}

function expectFiniteUnitNormals(geometry: BufferGeometry) {
  const n = attr(geometry, 'normal');
  for (let i = 0; i < n.count; i++) {
    const len = Math.hypot(n.getX(i), n.getY(i), n.getZ(i));
    expect(Number.isFinite(len)).toBe(true);
    expect(len).toBeCloseTo(1, 3);
  }
}

function expectUvsInUnitRange(geometry: BufferGeometry) {
  const uv = attr(geometry, 'uv');
  for (let i = 0; i < uv.count; i++) {
    expect(uv.getX(i)).toBeGreaterThanOrEqual(-1e-9);
    expect(uv.getX(i)).toBeLessThanOrEqual(1 + 1e-9);
    expect(uv.getY(i)).toBeGreaterThanOrEqual(-1e-9);
    expect(uv.getY(i)).toBeLessThanOrEqual(1 + 1e-9);
  }
}

describe.each(defaultMugProfiles.map((p) => [p.id, p] as const))('%s profile', (_id, profile) => {
  it('has a positive radius everywhere and a cavity', () => {
    for (let t = 0; t <= 1; t += 0.05) {
      expect(profile.radius(t)).toBeGreaterThan(0);
      expect(innerRadiusAt(profile, t * profile.height)).toBeGreaterThan(0.01);
    }
  });

  it('builds a closed outline from axis to axis', () => {
    const pts = buildBodyProfile(profile);
    expect(pts[0]!.x).toBe(0);
    expect(pts[0]!.y).toBe(0);
    expect(pts.at(-1)!.x).toBe(0);
    expect(pts.at(-1)!.y).toBeCloseTo(profile.baseThickness);
    for (const p of pts) expect(p.x).toBeGreaterThanOrEqual(0);
    // No zero-length segments (they would produce NaN normals).
    for (let i = 1; i < pts.length; i++) expect(pts[i]!.distanceTo(pts[i - 1]!)).toBeGreaterThan(1e-6);
    // The rim reaches the full height.
    expect(Math.max(...pts.map((p) => p.y))).toBeCloseTo(profile.height, 6);
  });

  it('keeps the configured wall thickness', () => {
    const pts = buildBodyProfile(profile);
    const top = pts.findIndex((p) => p.y >= profile.height - 1e-9);
    const outside = pts.slice(0, top);
    const inside = pts.slice(top);
    for (const y of [0.3, 0.5, 0.7].map((t) => t * profile.height)) {
      const closest = (side: typeof pts) => side.reduce((a, b) => (Math.abs(b.y - y) < Math.abs(a.y - y) ? b : a));
      const o = closest(outside);
      const i = closest(inside);
      expect(o.x - i.x).toBeCloseTo(profile.wallThickness, 3);
      expect(o.x).toBeCloseTo(outerRadiusAt(profile, o.y), 9);
    }
  });

  it('creates a body with unit normals pointing out of the material', () => {
    const g = createBodyGeometry(profile, { radialSegments: 32 });
    expectFiniteUnitNormals(g);
    expectUvsInUnitRange(g);
    const pos = attr(g, 'position');
    const nrm = attr(g, 'normal');
    const midY = profile.height / 2;
    let outerChecked = 0;
    let innerChecked = 0;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (Math.abs(y - midY) > profile.height * 0.05) continue;
      const radial = new Vector3(pos.getX(i), 0, pos.getZ(i));
      const r = radial.length();
      radial.normalize();
      const n = new Vector3(nrm.getX(i), nrm.getY(i), nrm.getZ(i));
      if (Math.abs(r - outerRadiusAt(profile, y)) < 1e-6) {
        expect(n.dot(radial)).toBeGreaterThan(0.9);
        outerChecked++;
      } else if (Math.abs(r - innerRadiusAt(profile, y)) < 1e-6) {
        expect(n.dot(radial)).toBeLessThan(-0.9);
        innerChecked++;
      }
    }
    expect(outerChecked).toBeGreaterThan(0);
    expect(innerChecked).toBeGreaterThan(0);
    g.dispose();
  });

  it('creates a handle outside the body on +X', () => {
    const g = createHandleGeometry(profile);
    expectFiniteUnitNormals(g);
    g.computeBoundingBox();
    const box = g.boundingBox!;
    expect(box.max.x).toBeGreaterThan(outerRadiusAt(profile, profile.handle.top * profile.height) + profile.handle.reach * 0.8);
    expect(box.max.y).toBeLessThan(profile.height);
    expect(box.min.y).toBeGreaterThan(0);
    const pts = handleCurvePoints(profile);
    // Both ends are embedded inside the wall.
    for (const p of [pts[0]!, pts.at(-1)!]) {
      expect(p.x).toBeLessThan(outerRadiusAt(profile, p.y));
      expect(p.x).toBeGreaterThan(innerRadiusAt(profile, p.y));
    }
    g.dispose();
  });

  it('creates a print band on the surface, inside the printable area, facing front', () => {
    const g = createPrintBandGeometry(profile);
    expectFiniteUnitNormals(g);
    expectUvsInUnitRange(g);
    const pos = attr(g, 'position');
    const uv = attr(g, 'uv');
    const { bottom, top, arc } = profile.printArea;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      expect(y).toBeGreaterThanOrEqual(bottom * profile.height - 1e-6);
      expect(y).toBeLessThanOrEqual(top * profile.height + 1e-6);
      const r = Math.hypot(x, z);
      expect(r).toBeGreaterThan(outerRadiusAt(profile, y));
      expect(r - outerRadiusAt(profile, y)).toBeLessThan(0.001);
      const angle = Math.atan2(x, z); // 0 = front (+Z), positive towards the handle (+X)
      expect(Math.abs(angle)).toBeLessThanOrEqual(arc / 2 + 1e-6);
      // U increases left → right as seen from the front, so text is not mirrored.
      expect(uv.getX(i)).toBeCloseTo((angle + arc / 2) / arc, 6);
    }
    // The band stays clear of the handle at +X (90°).
    expect(arc / 2).toBeLessThan(Math.PI / 2 - 0.1);
    g.dispose();
  });

  it('reports a plausible printable area size', () => {
    const { width, height } = printAreaSize(profile);
    expect(width).toBeGreaterThan(0.05);
    expect(height).toBeGreaterThan(0.03);
    expect(height).toBeLessThan(profile.height);
  });
});

describe('normalizedArcLengths', () => {
  it('runs from 0 to 1 monotonically', () => {
    const v = normalizedArcLengths(buildBodyProfile(defaultMugProfiles[0]!));
    expect(v[0]).toBe(0);
    expect(v.at(-1)).toBe(1);
    for (let i = 1; i < v.length; i++) expect(v[i]!).toBeGreaterThan(v[i - 1]!);
  });
});
