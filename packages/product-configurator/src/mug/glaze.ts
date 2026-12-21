import type { FontDefinition } from '../text/fonts.js';
import type { MugProfile } from './profiles.js';

/**
 * A ceramic glaze rendered with a physically based material (`MeshPhysicalMaterial`).
 * Presets approximate real glazes; handmade glazes vary from piece to piece.
 */
export interface GlazePreset {
  /** Stable id stored in configurations. */
  id: string;
  /** Label shown in the UI. */
  label: string;
  /** Base colour (CSS colour). Also used as the swatch. */
  color: string;
  /** Surface roughness, 0 (mirror) – 1 (matte). */
  roughness: number;
  /** Strength of the glossy glaze layer, 0–1. Default `0.6`. */
  clearcoat?: number;
  /** Roughness of the glossy layer, 0–1. Default `0.08`. */
  clearcoatRoughness?: number;
  /** Optional colour texture URL (multiplied with `color`). */
  mapUrl?: string;
  /** Optional normal map URL (e.g. for speckles or ridges). */
  normalMapUrl?: string;
  /** Optional roughness map URL. */
  roughnessMapUrl?: string;
  /** Normal map strength. Default `1`. */
  normalScale?: number;
  /** Texture repeat around and along the mug. Default `[2, 1]`. */
  textureRepeat?: [number, number];
}

/**
 * Resources required by the mug model and {@link createMugProduct}. Supply your own to use your shop's glazes, fonts and shapes.
 */
export interface MugResources {
  glazes: readonly GlazePreset[];
  fonts: readonly FontDefinition[];
  /** Available shapes. Default: classic, rounded and tapered ({@link defaultMugProfiles}). */
  shapes?: readonly MugProfile[];
}

/** Neutral, colour-only glazes so the mug works out of the box. Replace with your own. */
export const basicGlazes: readonly GlazePreset[] = [
  { id: 'cream', label: 'Cream', color: '#efe9dd', roughness: 0.32, clearcoat: 0.8 },
  { id: 'charcoal', label: 'Charcoal', color: '#2e2d2b', roughness: 0.42, clearcoat: 0.6 },
  { id: 'sage', label: 'Sage', color: '#a7b59c', roughness: 0.35, clearcoat: 0.7 },
  { id: 'ocean', label: 'Ocean', color: '#2f5b78', roughness: 0.28, clearcoat: 0.9 },
  { id: 'terracotta', label: 'Matte terracotta', color: '#b9654a', roughness: 0.85, clearcoat: 0.05 },
];

/** System font stacks (no downloads). Replace with your own font files for consistent results. */
export const basicFonts: readonly FontDefinition[] = [
  { id: 'serif', label: 'Serif', family: 'Georgia', fallback: 'serif' },
  { id: 'sans', label: 'Sans', family: 'Helvetica Neue', fallback: 'sans-serif', weight: 500 },
  { id: 'mono', label: 'Mono', family: 'Courier New', fallback: 'monospace', weight: 700 },
];
