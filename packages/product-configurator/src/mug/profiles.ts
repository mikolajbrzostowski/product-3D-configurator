/**
 * Mug profiles: the silhouette and dimensions of a mug shape. Units are metres.
 * Profiles are plain objects so shops can add their own shapes without touching geometry code.
 */

/** Handle placement and size. Heights are fractions of the mug height (0 = base, 1 = rim). */
export interface HandleSpec {
  /** Upper attachment height. */
  top: number;
  /** Lower attachment height. */
  bottom: number;
  /** How far the handle reaches out from the body, in metres. */
  reach: number;
  /** Radius of the handle cross-section, in metres. */
  thickness: number;
  /** Sideways squash of the cross-section (1 = round). Default `0.75`. */
  flatten?: number;
}

/**
 * The printable area. Heights are fractions of the mug height; `arc` is the angular width in
 * radians, centred on the front of the mug (the +Z axis, 90° away from the handle).
 */
export interface PrintAreaSpec {
  bottom: number;
  top: number;
  arc: number;
}

/** A mug shape. */
export interface MugProfile {
  /** Stable id stored in configurations. */
  id: string;
  /** Label shown in the UI. */
  label: string;
  /** Total height in metres. */
  height: number;
  /** Horizontal wall thickness in metres. */
  wallThickness: number;
  /** Thickness of the base in metres. */
  baseThickness: number;
  /** Outer radius (metres) at normalized height `t` (0 = base, 1 = rim). Must be positive. */
  radius: (t: number) => number;
  handle: HandleSpec;
  printArea: PrintAreaSpec;
}

/** Parameters shared by the built-in profile factories. */
export interface ProfileParams {
  id?: string;
  label?: string;
  height?: number;
  /** Outer radius at the rim. */
  radius?: number;
  wallThickness?: number;
  baseThickness?: number;
  handle?: Partial<HandleSpec>;
  printArea?: Partial<PrintAreaSpec>;
}

function base(params: ProfileParams, defaults: { id: string; label: string; height: number }) {
  const height = params.height ?? defaults.height;
  return {
    id: params.id ?? defaults.id,
    label: params.label ?? defaults.label,
    height,
    wallThickness: params.wallThickness ?? 0.0045,
    baseThickness: params.baseThickness ?? 0.007,
  };
}

/** Straight cylindrical mug. */
export function classicProfile(params: ProfileParams = {}): MugProfile {
  const b = base(params, { id: 'classic', label: 'Classic', height: 0.095 });
  const r = params.radius ?? 0.041;
  return {
    ...b,
    radius: () => r,
    handle: { top: 0.8, bottom: 0.26, reach: 0.034, thickness: 0.0065, ...params.handle },
    printArea: { bottom: 0.2, top: 0.84, arc: 2.3, ...params.printArea },
  };
}

/** Mug with a soft belly and a slightly narrower rim and foot. */
export function roundedProfile(params: ProfileParams = {}): MugProfile {
  const b = base(params, { id: 'rounded', label: 'Rounded', height: 0.088 });
  const rim = params.radius ?? 0.039;
  const belly = rim * 1.17;
  const foot = rim * 0.86;
  return {
    ...b,
    radius: (t) => {
      // Smooth curve: foot → widest at ~40% height → rim.
      const peak = 0.4;
      if (t <= peak) {
        const k = t / peak;
        return foot + (belly - foot) * Math.sin((k * Math.PI) / 2);
      }
      const k = (t - peak) / (1 - peak);
      return belly + (rim - belly) * (1 - Math.cos((k * Math.PI) / 2));
    },
    handle: { top: 0.78, bottom: 0.3, reach: 0.03, thickness: 0.0065, ...params.handle },
    printArea: { bottom: 0.24, top: 0.78, arc: 2.1, ...params.printArea },
  };
}

/** Conical mug, wider at the rim than at the base. */
export function taperedProfile(params: ProfileParams = {}): MugProfile {
  const b = base(params, { id: 'tapered', label: 'Tapered', height: 0.1 });
  const rim = params.radius ?? 0.045;
  const foot = rim * 0.72;
  return {
    ...b,
    radius: (t) => foot + (rim - foot) * t,
    handle: { top: 0.8, bottom: 0.3, reach: 0.032, thickness: 0.0065, ...params.handle },
    printArea: { bottom: 0.22, top: 0.84, arc: 2.2, ...params.printArea },
  };
}

/** The three built-in profiles: classic, rounded and tapered. */
export const defaultMugProfiles: readonly MugProfile[] = [classicProfile(), roundedProfile(), taperedProfile()];
