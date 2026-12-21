import { describe, expect, it } from 'vitest';
import { layoutText } from './layout.js';

// Every character is 0.5em wide.
const measure = (s: string, px: number) => s.length * px * 0.5;

describe('layoutText', () => {
  it('returns no lines for blank text', () => {
    expect(layoutText('   ', { width: 100, height: 50, fontSize: 20, measure }).lines).toEqual([]);
  });

  it('keeps the preferred size when the text fits and centres it', () => {
    const r = layoutText('Hello', { width: 200, height: 100, fontSize: 20, measure });
    expect(r.fontSize).toBe(20);
    expect(r.overflow).toBe(false);
    expect(r.lines).toEqual([{ text: 'Hello', x: 100, y: 50, width: 50 }]);
  });

  it('keeps a paragraph on one line when moderate shrinking is enough', () => {
    // 14 chars × 10 px = 140 px at 20 px; fits 100 px at ~14 px (≥ 60 % of 20).
    const r = layoutText('aaaa bbbb cccc', { width: 100, height: 200, fontSize: 20, measure });
    expect(r.lines.map((l) => l.text)).toEqual(['aaaa bbbb cccc']);
    expect(r.fontSize).toBe(14);
  });

  it('wraps words onto multiple lines', () => {
    const r = layoutText('aaaa bbbb cccc', { width: 100, height: 200, fontSize: 20, measure, singleLineScale: 1 });
    expect(r.lines.map((l) => l.text)).toEqual(['aaaa bbbb', 'cccc']);
    expect(r.fontSize).toBe(20);
    // Lines are vertically centred around the middle.
    const [a, b] = r.lines;
    expect(((a?.y ?? 0) + (b?.y ?? 0)) / 2).toBeCloseTo(100);
  });

  it('shrinks the font until a long word fits the width', () => {
    const r = layoutText('Supercalifragilistic', { width: 100, height: 100, fontSize: 40, measure });
    expect(r.overflow).toBe(false);
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0]!.width).toBeLessThanOrEqual(100);
    expect(r.fontSize).toBeLessThan(40);
  });

  it('shrinks the font until all lines fit the height', () => {
    const r = layoutText('a b c d e f', { width: 20, height: 60, fontSize: 30, measure, lineHeight: 1 });
    expect(r.lines.length * r.fontSize).toBeLessThanOrEqual(60);
  });

  it('respects padding and explicit line breaks', () => {
    const r = layoutText('ab\ncd', { width: 100, height: 100, fontSize: 20, padding: 10, measure });
    expect(r.lines.map((l) => l.text)).toEqual(['ab', 'cd']);
  });

  it('flags overflow when even the minimum size does not fit', () => {
    const r = layoutText('x'.repeat(50), { width: 50, height: 10, fontSize: 10, minFontSize: 8, measure });
    expect(r.overflow).toBe(true);
    expect(r.fontSize).toBe(8);
  });
});
