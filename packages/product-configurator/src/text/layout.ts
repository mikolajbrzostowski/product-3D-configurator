/** Options of {@link layoutText}. All sizes are in canvas pixels. */
export interface TextLayoutOptions {
  /** Width of the drawable area. */
  width: number;
  /** Height of the drawable area. */
  height: number;
  /** Preferred font size; reduced until the text fits. */
  fontSize: number;
  /** Smallest acceptable font size. Default `8`. */
  minFontSize?: number;
  /** Line height as a multiple of the font size. Default `1.15`. */
  lineHeight?: number;
  /** Inner padding on every side. Default `0`. */
  padding?: number;
  /**
   * Before wrapping, a paragraph is kept on one line if that needs at most this much shrinking
   * (fraction of `fontSize`). Default `0.6`.
   */
  singleLineScale?: number;
  /** Width of `text` rendered at `fontSize`. Assumed proportional to the font size. */
  measure: (text: string, fontSize: number) => number;
}

/** One laid-out line. `x` is the horizontal centre, `y` the vertical centre of the line. */
export interface TextLayoutLine {
  text: string;
  x: number;
  y: number;
  width: number;
}

/** Result of {@link layoutText}. */
export interface TextLayout {
  fontSize: number;
  lines: TextLayoutLine[];
  /** `true` when the text did not fit even at `minFontSize`. */
  overflow: boolean;
}

function wrap(text: string, maxWidth: number, fontSize: number, measure: TextLayoutOptions['measure']): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let line = words[0] ?? '';
    for (const word of words.slice(1)) {
      const candidate = `${line} ${word}`;
      if (measure(candidate, fontSize) <= maxWidth) line = candidate;
      else {
        lines.push(line);
        line = word;
      }
    }
    lines.push(line);
  }
  return lines;
}

/**
 * Wraps and centres text inside a rectangle, shrinking the font until everything fits.
 * Pure function: pass a `measure` callback (e.g. backed by `CanvasRenderingContext2D.measureText`).
 */
export function layoutText(text: string, options: TextLayoutOptions): TextLayout {
  const { width, height, measure, lineHeight = 1.15, padding = 0, minFontSize = 8 } = options;
  const innerW = Math.max(0, width - padding * 2);
  const innerH = Math.max(0, height - padding * 2);
  const trimmed = text.trim();
  if (!trimmed) return { fontSize: options.fontSize, lines: [], overflow: false };

  let fontSize = Math.max(minFontSize, options.fontSize);
  // Prefer one line per paragraph when only moderate shrinking is needed: it reads better on a mug.
  const paragraphs = trimmed.split('\n');
  const widest = Math.max(...paragraphs.map((p) => measure(p.trim(), fontSize)));
  const singleLineSize = Math.min(
    fontSize,
    widest > 0 ? (fontSize * innerW) / widest : fontSize,
    innerH / (paragraphs.length * lineHeight),
  );
  const keepLines = singleLineSize >= fontSize * (options.singleLineScale ?? 0.6) && singleLineSize >= minFontSize;
  if (keepLines) fontSize = Math.floor(singleLineSize);

  let lines: string[] = [];
  let overflow = false;
  for (;;) {
    lines = keepLines ? paragraphs.map((p) => p.trim()) : wrap(trimmed, innerW, fontSize, measure);
    const fitsWidth = lines.every((l) => measure(l, fontSize) <= innerW);
    const fitsHeight = lines.length * fontSize * lineHeight <= innerH || lines.length === 1 && fontSize <= innerH;
    if (fitsWidth && fitsHeight) break;
    if (fontSize <= minFontSize) {
      overflow = true;
      break;
    }
    fontSize = Math.max(minFontSize, Math.floor(fontSize * 0.92));
  }

  const step = fontSize * lineHeight;
  const top = height / 2 - ((lines.length - 1) * step) / 2;
  return {
    fontSize,
    overflow,
    lines: lines.map((l, i) => ({ text: l, x: width / 2, y: top + i * step, width: measure(l, fontSize) })),
  };
}
