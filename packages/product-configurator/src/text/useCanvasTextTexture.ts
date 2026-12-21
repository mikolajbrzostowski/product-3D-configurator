import { useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { fontShorthand, loadFont, type FontDefinition } from './fonts.js';
import { layoutText } from './layout.js';

/** Options of {@link useCanvasTextTexture}. */
export interface CanvasTextOptions {
  text: string;
  font: FontDefinition;
  /** CSS colour of the text. */
  color: string;
  /** Preferred font size as a fraction of the texture height (0–1). Text shrinks to fit. */
  size: number;
  /** Texture width in pixels. */
  width: number;
  /** Texture height in pixels. */
  height: number;
  /** Padding as a fraction of the texture height. Default `0.08`. */
  padding?: number;
  /** Line height multiple. Default `1.1`. */
  lineHeight?: number;
}

/**
 * Renders text into a transparent canvas and returns it as a Three.js texture. The canvas and texture
 * are reused across text, font and colour changes (only redrawn), recreated only when the pixel size
 * changes, and disposed on unmount. Waits for the font to load before drawing.
 */
export function useCanvasTextTexture(options: CanvasTextOptions): CanvasTexture {
  const { text, font, color, size, width, height, padding = 0.08, lineHeight = 1.1 } = options;
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);

  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width));
    canvas.height = Math.max(1, Math.round(height));
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    return t;
  }, [width, height, gl]);

  useEffect(() => () => texture.dispose(), [texture]);

  useEffect(() => {
    let cancelled = false;
    const canvas = texture.image as HTMLCanvasElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    void loadFont(font, text).then(() => {
      if (cancelled) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const pad = canvas.height * padding;
      const layout = layoutText(text, {
        width: canvas.width,
        height: canvas.height,
        padding: pad,
        lineHeight,
        fontSize: Math.max(8, size * canvas.height),
        measure: (s, px) => {
          ctx.font = fontShorthand(font, px);
          return ctx.measureText(s).width;
        },
      });
      ctx.font = fontShorthand(font, layout.fontSize);
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const line of layout.lines) ctx.fillText(line.text, line.x, line.y);
      texture.needsUpdate = true;
      invalidate();
    });
    return () => {
      cancelled = true;
    };
  }, [texture, text, font, color, size, padding, lineHeight, invalidate]);

  return texture;
}
