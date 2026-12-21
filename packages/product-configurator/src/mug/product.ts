import type {
  ColorOption,
  ColorPreset,
  ProductDefinition,
  RangeOption,
  SelectOption,
  TextOption,
  ValuesOf,
} from '../core/definition.js';
import type { MugResources } from './glaze.js';
import { defaultMugProfiles } from './profiles.js';

/** The options of the mug product. */
export type MugOptions = {
  shape: SelectOption;
  glaze: SelectOption;
  text: TextOption;
  font: SelectOption;
  textColor: ColorOption;
  textSize: RangeOption;
};

/** The mug product definition type. */
export type MugProduct = ProductDefinition<MugOptions>;

/** Configuration values of the mug. */
export type MugValues = ValuesOf<MugProduct>;

/** Settings of {@link createMugProduct}. */
export interface MugProductSettings {
  /** Product id. Default `"ceramic-mug"`. */
  id?: string;
  /** Product label. Default `"Ceramic mug"`. */
  label?: string;
  /** Maximum personalization length. Default `24`. */
  maxTextLength?: number;
  /** Text colour presets. */
  textColors?: readonly ColorPreset[];
  /** Allow arbitrary text colours besides the presets. Default `true`. */
  allowCustomTextColor?: boolean;
  /** Override default values. */
  defaults?: Partial<MugValues>;
}

/** Default text colour presets. */
export const defaultTextColors: readonly ColorPreset[] = [
  { value: '#1d1c1a', label: 'Ink' },
  { value: '#ffffff', label: 'White' },
  { value: '#b08d57', label: 'Gold' },
  { value: '#24395e', label: 'Navy' },
  { value: '#9b3d2c', label: 'Rust' },
];

/**
 * Builds the mug product definition from your resources, so glaze and font choices always match
 * the assets you supply.
 *
 * @throws if `resources` contains no glazes or no fonts.
 */
export function createMugProduct(resources: MugResources, settings: MugProductSettings = {}): MugProduct {
  const shapes = resources.shapes ?? defaultMugProfiles;
  const textColors = settings.textColors ?? defaultTextColors;
  const d = settings.defaults ?? {};
  if (shapes.length === 0) throw new Error('createMugProduct: at least one shape is required.');
  if (resources.glazes.length === 0) throw new Error('createMugProduct: at least one glaze is required.');
  if (resources.fonts.length === 0) throw new Error('createMugProduct: at least one font is required.');
  const first = <T extends { id: string }>(list: readonly T[]) => list[0]!.id;
  const has = (list: readonly { id: string }[], id: string | undefined) => id !== undefined && list.some((x) => x.id === id);

  return {
    id: settings.id ?? 'ceramic-mug',
    label: settings.label ?? 'Ceramic mug',
    options: {
      shape: {
        type: 'select',
        label: 'Shape',
        display: 'buttons',
        choices: shapes.map((s) => ({ id: s.id, label: s.label })),
        default: has(shapes, d.shape) ? d.shape! : first(shapes),
      },
      glaze: {
        type: 'select',
        label: 'Glaze',
        display: 'swatch',
        choices: resources.glazes.map((g) => ({ id: g.id, label: g.label, swatch: g.color })),
        default: has(resources.glazes, d.glaze) ? d.glaze! : first(resources.glazes),
      },
      text: {
        type: 'text',
        label: 'Personal text',
        placeholder: 'Add your text',
        maxLength: settings.maxTextLength ?? 24,
        default: d.text ?? '',
      },
      font: {
        type: 'select',
        label: 'Font',
        display: 'buttons',
        choices: resources.fonts.map((f) => ({ id: f.id, label: f.label })),
        default: has(resources.fonts, d.font) ? d.font! : first(resources.fonts),
      },
      textColor: {
        type: 'color',
        label: 'Text colour',
        presets: textColors,
        allowCustom: settings.allowCustomTextColor ?? true,
        default: d.textColor ?? textColors[0]?.value ?? '#1d1c1a',
      },
      textSize: {
        type: 'range',
        label: 'Text size',
        min: 20,
        max: 100,
        step: 5,
        unit: '%',
        default: d.textSize ?? 45,
      },
    },
  };
}
