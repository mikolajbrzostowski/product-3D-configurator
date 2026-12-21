import { describe, expect, expectTypeOf, it } from 'vitest';
import { checkProductDefinition, defineProduct, type ValuesOf } from './definition.js';
import {
  configurationsEqual,
  createConfiguration,
  normalizeConfiguration,
  normalizeHexColor,
  parseConfiguration,
  serializeConfiguration,
  setOptionValue,
  snapToRange,
  validateConfiguration,
} from './configuration.js';

const product = defineProduct({
  id: 'test-mug',
  options: {
    shape: {
      type: 'select',
      label: 'Shape',
      default: 'classic',
      choices: [
        { id: 'classic', label: 'Classic' },
        { id: 'tapered', label: 'Tapered' },
      ],
    },
    color: { type: 'color', label: 'Colour', default: '#112233' },
    text: { type: 'text', label: 'Text', default: 'Hi', maxLength: 5 },
    size: { type: 'range', label: 'Size', min: 0.5, max: 1.5, step: 0.25, default: 1 },
  },
});

describe('defineProduct / ValuesOf', () => {
  it('infers precise value types', () => {
    type V = ValuesOf<typeof product>;
    expectTypeOf<V['shape']>().toEqualTypeOf<'classic' | 'tapered'>();
    expectTypeOf<V['size']>().toEqualTypeOf<number>();
    expectTypeOf<V['text']>().toEqualTypeOf<string>();
    expectTypeOf<V['color']>().toEqualTypeOf<string>();
  });

  it('accepts a consistent definition', () => {
    expect(checkProductDefinition(product)).toEqual([]);
  });

  it('reports inconsistent definitions', () => {
    const issues = checkProductDefinition({
      id: 'bad',
      options: {
        a: { type: 'select', label: 'A', default: 'x', choices: [] },
        b: { type: 'range', label: 'B', min: 2, max: 1, step: 0, default: 5 },
        c: { type: 'color', label: 'C', default: 'red' },
        d: { type: 'text', label: 'D', default: 'toolong', maxLength: 3 },
      },
    });
    expect(issues.map((i) => i.option)).toEqual(['a', 'a', 'b', 'b', 'b', 'c', 'd']);
  });
});

describe('createConfiguration', () => {
  it('uses defaults', () => {
    expect(createConfiguration(product)).toEqual({
      productId: 'test-mug',
      values: { shape: 'classic', color: '#112233', text: 'Hi', size: 1 },
    });
  });

  it('applies valid overrides and repairs invalid ones', () => {
    const c = createConfiguration(product, { shape: 'tapered', size: 99, color: 'nope' });
    expect(c.values).toEqual({ shape: 'tapered', color: '#112233', text: 'Hi', size: 1.5 });
  });
});

describe('normalizeConfiguration', () => {
  it('returns defaults for non-objects', () => {
    expect(normalizeConfiguration(product, null)).toEqual(createConfiguration(product));
    expect(normalizeConfiguration(product, 'x')).toEqual(createConfiguration(product));
    expect(normalizeConfiguration(product, [1])).toEqual(createConfiguration(product));
  });

  it('accepts bare values objects and drops unknown keys', () => {
    const c = normalizeConfiguration(product, { shape: 'tapered', extra: 1 });
    expect(c.values).toEqual({ shape: 'tapered', color: '#112233', text: 'Hi', size: 1 });
  });

  it('normalizes every option type', () => {
    const c = normalizeConfiguration(product, {
      productId: 'other',
      values: { shape: 'unknown', color: '#ABC', text: 'Hello world\u0007', size: '0.6' },
    });
    expect(c).toEqual({
      productId: 'test-mug',
      values: { shape: 'classic', color: '#aabbcc', text: 'Hello', size: 0.5 },
    });
  });

  it('replaces newlines in single-line text and truncates by code point', () => {
    const c = normalizeConfiguration(product, { text: 'a\nb😀cd' });
    expect(c.values.text).toBe('a b😀c');
  });
});

describe('snapToRange', () => {
  it('clamps and snaps without floating point noise', () => {
    expect(snapToRange(0.1 + 0.2, { min: 0, max: 1, step: 0.1 })).toBe(0.3);
    expect(snapToRange(-5, { min: 0, max: 1, step: 0.1 })).toBe(0);
    expect(snapToRange(7, { min: 0, max: 10, step: 3 })).toBe(6);
    expect(snapToRange(10, { min: 0, max: 10, step: 3 })).toBe(9);
  });
});

describe('normalizeHexColor', () => {
  it('handles valid and invalid input', () => {
    expect(normalizeHexColor(' #FFAA00 ')).toBe('#ffaa00');
    expect(normalizeHexColor('#fa0')).toBe('#ffaa00');
    expect(normalizeHexColor('red')).toBeUndefined();
    expect(normalizeHexColor(123)).toBeUndefined();
  });

  it('restricts to presets when custom colours are disallowed', () => {
    const p = defineProduct({
      id: 'p',
      options: {
        c: {
          type: 'color',
          label: 'C',
          default: '#000000',
          allowCustom: false,
          presets: [{ value: '#000000', label: 'Black' }, { value: '#FFFFFF', label: 'White' }],
        },
      },
    });
    expect(normalizeConfiguration(p, { c: '#ffffff' }).values.c).toBe('#ffffff');
    expect(normalizeConfiguration(p, { c: '#ff0000' }).values.c).toBe('#000000');
  });
});

describe('validateConfiguration', () => {
  it('accepts a valid configuration', () => {
    expect(validateConfiguration(product, createConfiguration(product))).toEqual({ valid: true, issues: [] });
  });

  it('rejects non-objects', () => {
    const r = validateConfiguration(product, { values: 1 });
    expect(r.valid).toBe(false);
    expect(r.issues[0]?.code).toBe('not-an-object');
  });

  it('reports each problem with a code', () => {
    const r = validateConfiguration(product, {
      productId: 'other',
      values: { shape: 'round', color: '#ABCDEF', text: 5, extra: true },
    });
    expect(r.valid).toBe(false);
    expect(r.issues.map((i) => [i.option, i.code])).toEqual([
      [undefined, 'wrong-product'],
      ['shape', 'invalid-value'],
      ['color', 'invalid-value'],
      ['text', 'invalid-type'],
      ['size', 'missing'],
      ['extra', 'unknown-option'],
    ]);
  });

  it('rejects off-step ranges and overlong text', () => {
    const r = validateConfiguration(product, {
      productId: 'test-mug',
      values: { shape: 'classic', color: '#112233', text: 'toolong', size: 1.1 },
    });
    expect(r.issues.map((i) => i.option)).toEqual(['text', 'size']);
  });
});

describe('setOptionValue', () => {
  const base = createConfiguration(product);

  it('returns a new normalized configuration without mutating the input', () => {
    const next = setOptionValue(product, base, 'size', 1.3);
    expect(next.values.size).toBe(1.25);
    expect(base.values.size).toBe(1);
  });

  it('keeps the previous value when the new one is invalid', () => {
    expect(setOptionValue(product, base, 'shape', 'oval')).toBe(base);
  });

  it('returns the same object when nothing changes', () => {
    expect(setOptionValue(product, base, 'text', 'Hi')).toBe(base);
  });
});

describe('serialization', () => {
  it('round-trips through JSON', () => {
    const c = setOptionValue(product, createConfiguration(product), 'shape', 'tapered');
    const parsed = parseConfiguration(product, serializeConfiguration(c));
    expect(parsed).toEqual(c);
    expect(configurationsEqual(parsed, c)).toBe(true);
  });

  it('falls back to defaults for malformed JSON', () => {
    expect(parseConfiguration(product, '{oops')).toEqual(createConfiguration(product));
  });
});

describe('configurationsEqual', () => {
  it('compares values shallowly', () => {
    const a = createConfiguration(product);
    expect(configurationsEqual(a, { ...a, values: { ...a.values } })).toBe(true);
    expect(configurationsEqual(a, setOptionValue(product, a, 'text', 'Yo'))).toBe(false);
  });
});
