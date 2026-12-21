import { describe, expect, it } from 'vitest';
import { checkProductDefinition } from '../core/definition.js';
import { createConfiguration, normalizeConfiguration, validateConfiguration } from '../core/configuration.js';
import { basicFonts, basicGlazes } from './glaze.js';
import { createMugProduct } from './product.js';
import { defaultMugProfiles } from './profiles.js';

const resources = { glazes: basicGlazes, fonts: basicFonts };

describe('createMugProduct', () => {
  it('builds a consistent definition from resources', () => {
    const mug = createMugProduct(resources);
    expect(checkProductDefinition(mug)).toEqual([]);
    expect(mug.options.shape.choices.map((c) => c.id)).toEqual(defaultMugProfiles.map((p) => p.id));
    expect(mug.options.glaze.choices.map((c) => c.id)).toEqual(basicGlazes.map((g) => g.id));
    expect(mug.options.glaze.choices[0]?.swatch).toBe(basicGlazes[0]?.color);
    expect(mug.options.font.choices.map((c) => c.id)).toEqual(basicFonts.map((f) => f.id));
  });

  it('produces a valid default configuration', () => {
    const mug = createMugProduct(resources);
    const config = createConfiguration(mug);
    expect(validateConfiguration(mug, config).valid).toBe(true);
    expect(config.values).toMatchObject({ shape: 'classic', glaze: 'cream', text: '', font: 'serif', textSize: 45 });
  });

  it('honours settings and valid defaults, ignores unknown ids', () => {
    const mug = createMugProduct(resources, {
      id: 'shop-mug',
      maxTextLength: 10,
      defaults: { shape: 'tapered', glaze: 'missing', text: 'Hello' },
    });
    expect(mug.id).toBe('shop-mug');
    expect(mug.options.shape.default).toBe('tapered');
    expect(mug.options.glaze.default).toBe('cream');
    expect(normalizeConfiguration(mug, { text: 'x'.repeat(30) }).values.text).toHaveLength(10);
  });

  it('uses custom shapes from resources', () => {
    const mug = createMugProduct({ ...resources, shapes: [defaultMugProfiles[2]!] });
    expect(mug.options.shape.choices).toEqual([{ id: 'tapered', label: 'Tapered' }]);
  });

  it('rejects empty resources', () => {
    expect(() => createMugProduct({ glazes: [], fonts: basicFonts })).toThrow(/glaze/);
    expect(() => createMugProduct({ glazes: basicGlazes, fonts: [] })).toThrow(/font/);
  });
});
