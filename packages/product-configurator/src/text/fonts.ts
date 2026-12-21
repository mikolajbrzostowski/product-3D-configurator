/** A font the consumer makes available for personalization text. */
export interface FontDefinition {
  /** Stable id stored in configurations. */
  id: string;
  /** Label shown in the UI. */
  label: string;
  /** CSS font family name. */
  family: string;
  /**
   * Optional font file URL (woff2/woff/ttf). When given, the font is registered with the
   * `FontFace` API; otherwise it must already be available (installed or declared via `@font-face`).
   */
  url?: string;
  /** CSS font weight. Default `400`. */
  weight?: string | number;
  /** CSS font style. Default `normal`. */
  style?: string;
  /** Generic family used while loading or if loading fails. Default `sans-serif`. */
  fallback?: string;
}

/** Builds a CSS `font` shorthand for canvas drawing. */
export function fontShorthand(font: FontDefinition, sizePx: number): string {
  const family = font.family.replace(/["\\]/g, '');
  return `${font.style ?? 'normal'} ${font.weight ?? 400} ${Math.round(sizePx)}px "${family}", ${font.fallback ?? 'sans-serif'}`;
}

const cache = new Map<string, Promise<boolean>>();

/**
 * Makes sure a font is ready before drawing with it. Resolves `true` when the font is available,
 * `false` when it could not be loaded (drawing then uses the fallback family). Never rejects.
 *
 * Pass `sampleText` to also load the `unicode-range` subsets needed for those characters
 * (e.g. accented letters served from a separate font file).
 */
export async function loadFont(font: FontDefinition, sampleText?: string): Promise<boolean> {
  const ready = await registerFont(font);
  if (!ready || !sampleText) return ready;
  try {
    await document.fonts.load(fontShorthand(font, 48), sampleText);
  } catch {
    // Missing subsets fall back to other fonts per character; not fatal.
  }
  return true;
}

function registerFont(font: FontDefinition): Promise<boolean> {
  if (typeof document === 'undefined' || !('fonts' in document)) return Promise.resolve(false);
  const key = [font.family, font.weight ?? 400, font.style ?? 'normal', font.url ?? ''].join('|');
  let pending = cache.get(key);
  if (!pending) {
    pending = (async () => {
      try {
        if (font.url) {
          const face = new FontFace(font.family, `url(${JSON.stringify(font.url)})`, {
            weight: String(font.weight ?? 400),
            style: font.style ?? 'normal',
          });
          await face.load();
          document.fonts.add(face);
        }
        const css = fontShorthand(font, 48);
        await document.fonts.load(css);
        return document.fonts.check(css);
      } catch (error) {
        console.warn(`[product-configurator] Font "${font.family}" failed to load; using fallback.`, error);
        return false;
      }
    })();
    cache.set(key, pending);
  }
  return pending;
}
