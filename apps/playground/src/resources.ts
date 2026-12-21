/**
 * Playground resources. Everything here belongs to the *consuming app*, not to the library:
 * the shop decides which glazes, fonts and shapes exist.
 */
import '@fontsource/fraunces/500.css';
import '@fontsource/inter/500.css';
import '@fontsource/caveat/600.css';
import '@fontsource/pacifico/400.css';
import '@fontsource/space-mono/700.css';
import caveatUrl from '@fontsource/caveat/files/caveat-latin-600-normal.woff2?url';
import frauncesUrl from '@fontsource/fraunces/files/fraunces-latin-500-normal.woff2?url';
import spaceMonoUrl from '@fontsource/space-mono/files/space-mono-latin-700-normal.woff2?url';
import { classicProfile, createMugProduct, defaultMugProfiles, type GlazePreset, type MugResources } from 'product-configurator/mug';

/** Deterministic PRNG so generated textures are identical on every load. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a tileable speckle texture as a data URL. Stands in for a photographed glaze texture
 * that a shop would normally host itself. Tileable because speckles wrap around the edges.
 */
function speckleTexture(seed: number, speckle: string, count: number, size = 512): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  const rand = mulberry32(seed);
  ctx.fillStyle = speckle;
  for (let i = 0; i < count; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.4 + rand() ** 3 * 2.2;
    ctx.globalAlpha = 0.35 + rand() * 0.6;
    for (const dx of [-size, 0, size]) {
      for (const dy of [-size, 0, size]) {
        ctx.beginPath();
        ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return canvas.toDataURL('image/png');
}

const oatSpeckle = speckleTexture(7, '#4a3a2a', 2200);
const graniteSpeckle = speckleTexture(11, '#1c1c1c', 3200);

// ——— Configurator page: CSS-loaded fonts (via @fontsource), colour + textured glazes ———

export const studioGlazes: GlazePreset[] = [
  { id: 'porcelain', label: 'Porcelain white', color: '#f4f1ea', roughness: 0.25, clearcoat: 0.9 },
  { id: 'oat', label: 'Speckled oat', color: '#e6d9c3', roughness: 0.4, clearcoat: 0.7, mapUrl: oatSpeckle, textureRepeat: [3, 1] },
  { id: 'celadon', label: 'Celadon', color: '#b8c8b0', roughness: 0.22, clearcoat: 1 },
  { id: 'cobalt', label: 'Cobalt', color: '#27467a', roughness: 0.2, clearcoat: 1 },
  { id: 'blush', label: 'Blush', color: '#e3c1b4', roughness: 0.35, clearcoat: 0.8 },
  { id: 'charcoal', label: 'Matte charcoal', color: '#353331', roughness: 0.82, clearcoat: 0.05 },
];

export const studioResources: MugResources = {
  glazes: studioGlazes,
  fonts: [
    { id: 'fraunces', label: 'Serif', family: 'Fraunces', weight: 500, fallback: 'serif' },
    { id: 'inter', label: 'Sans', family: 'Inter', weight: 500, fallback: 'sans-serif' },
    { id: 'caveat', label: 'Hand', family: 'Caveat', weight: 600, fallback: 'cursive' },
    { id: 'pacifico', label: 'Script', family: 'Pacifico', fallback: 'cursive' },
  ],
};

export const studioMug = createMugProduct(studioResources, {
  defaults: { text: 'Good morning', font: 'caveat', glaze: 'oat' },
});

// ——— Custom UI page: fonts loaded from URLs, custom shapes, a deliberately broken texture ———

export const customResources: MugResources = {
  shapes: [
    classicProfile({ id: 'espresso', label: 'Espresso', height: 0.062, radius: 0.031, handle: { reach: 0.022, thickness: 0.005 } }),
    ...defaultMugProfiles,
  ],
  glazes: [
    { id: 'granite', label: 'Granite', color: '#d9d6d0', roughness: 0.5, clearcoat: 0.5, mapUrl: graniteSpeckle, textureRepeat: [4, 1.5] },
    { id: 'mustard', label: 'Mustard', color: '#d1a23a', roughness: 0.3, clearcoat: 0.9 },
    { id: 'forest', label: 'Forest', color: '#2f4a3a', roughness: 0.3, clearcoat: 0.9 },
    // Demonstrates graceful failure: the texture 404s, the mug falls back to the plain colour.
    { id: 'broken', label: 'Missing texture (fallback demo)', color: '#c9b7d6', roughness: 0.3, clearcoat: 0.8, mapUrl: '/missing-texture.png' },
  ],
  fonts: [
    { id: 'caveat', label: 'Caveat', family: 'Caveat Demo', url: caveatUrl, weight: 600, fallback: 'cursive' },
    { id: 'fraunces', label: 'Fraunces', family: 'Fraunces Demo', url: frauncesUrl, weight: 500, fallback: 'serif' },
    { id: 'mono', label: 'Space Mono', family: 'Space Mono Demo', url: spaceMonoUrl, weight: 700, fallback: 'monospace' },
  ],
};

export const customMug = createMugProduct(customResources, {
  id: 'custom-mug',
  maxTextLength: 16,
  allowCustomTextColor: false,
  textColors: [
    { value: '#111111', label: 'Black' },
    { value: '#ffffff', label: 'White' },
    { value: '#8c2f1b', label: 'Oxide red' },
  ],
  defaults: { text: 'hello', font: 'mono', glaze: 'granite', shape: 'espresso', textColor: '#111111' },
});
