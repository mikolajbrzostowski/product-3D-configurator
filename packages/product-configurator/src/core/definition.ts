/**
 * Product definitions: a typed, JSON-serializable description of what can be configured.
 * This module has no dependency on React or Three.js.
 */

/** One selectable choice of a {@link SelectOption}. */
export interface Choice {
  /** Stable identifier stored in the configuration. */
  readonly id: string;
  /** Human-readable label shown in the UI. */
  readonly label: string;
  /** Optional CSS colour used to render the choice as a swatch. */
  readonly swatch?: string;
  /** Optional longer description. */
  readonly description?: string;
}

interface BaseOption {
  /** Human-readable label shown in the UI. */
  readonly label: string;
  /** Optional help text. */
  readonly description?: string;
}

/** Pick exactly one of a fixed list of choices. */
export interface SelectOption extends BaseOption {
  readonly type: 'select';
  readonly choices: readonly Choice[];
  /** Id of the default choice. Must be one of `choices`. */
  readonly default: string;
  /** Rendering hint for the default UI. Defaults to `swatch` when every choice has a swatch, else `buttons`. */
  readonly display?: 'swatch' | 'buttons';
}

/** A colour preset offered by a {@link ColorOption}. */
export interface ColorPreset {
  readonly value: string;
  readonly label: string;
}

/** A colour stored as a lowercase `#rrggbb` string. */
export interface ColorOption extends BaseOption {
  readonly type: 'color';
  readonly default: string;
  readonly presets?: readonly ColorPreset[];
  /** Whether arbitrary colours (not only presets) are allowed. Defaults to `true`. */
  readonly allowCustom?: boolean;
}

/** Free text, truncated to `maxLength` characters. */
export interface TextOption extends BaseOption {
  readonly type: 'text';
  readonly default: string;
  readonly maxLength: number;
  readonly placeholder?: string;
  /** Allow line breaks. Defaults to `false`. */
  readonly multiline?: boolean;
}

/** A number between `min` and `max`, snapped to `step`. */
export interface RangeOption extends BaseOption {
  readonly type: 'range';
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly default: number;
  /** Optional unit suffix shown in the UI, e.g. `"%"`. */
  readonly unit?: string;
}

/** Any supported option. */
export type OptionDefinition = SelectOption | ColorOption | TextOption | RangeOption;

/** The type discriminator of an option. */
export type OptionType = OptionDefinition['type'];

/** Map of option key to option definition. Key order is the display order. */
export type OptionMap = Readonly<Record<string, OptionDefinition>>;

/** A configurable product. Plain data: safe to serialize, store or send over the network. */
export interface ProductDefinition<O extends OptionMap = OptionMap> {
  /** Stable product identifier, copied into every configuration. */
  readonly id: string;
  /** Optional human-readable name. */
  readonly label?: string;
  /** The configurable options. */
  readonly options: O;
}

/** A primitive configuration value. */
export type OptionValue = string | number;

/** Untyped configuration values. */
export type ConfigurationValues = Readonly<Record<string, OptionValue>>;

/** The value type of a single option: select → union of choice ids, range → number, others → string. */
export type ValueOf<O extends OptionDefinition> = O extends SelectOption
  ? O['choices'][number]['id']
  : O extends RangeOption
    ? number
    : string;

/** The fully typed values object of a product definition. */
export type ValuesOf<P extends ProductDefinition> = {
  -readonly [K in keyof P['options']]: ValueOf<P['options'][K]>;
};

/**
 * Identity helper that preserves literal types so that {@link ValuesOf} can infer
 * precise value types (e.g. `'classic' | 'rounded'` instead of `string`).
 *
 * @example
 * const tShirt = defineProduct({
 *   id: 'tshirt',
 *   options: {
 *     size: { type: 'select', label: 'Size', default: 'm', choices: [{ id: 's', label: 'S' }, { id: 'm', label: 'M' }] },
 *     print: { type: 'text', label: 'Print', default: '', maxLength: 20 },
 *   },
 * });
 * type Values = ValuesOf<typeof tShirt>; // { size: 's' | 'm'; print: string }
 */
export function defineProduct<const O extends OptionMap>(product: ProductDefinition<O>): ProductDefinition<O> {
  return product;
}

/** A problem found in a product definition. */
export interface DefinitionIssue {
  readonly option: string;
  readonly message: string;
}

/**
 * Checks a product definition for internal consistency (defaults inside their domain,
 * non-empty choice lists, sane ranges). Returns an empty array when the definition is valid.
 */
export function checkProductDefinition(product: ProductDefinition): DefinitionIssue[] {
  const issues: DefinitionIssue[] = [];
  for (const [key, option] of Object.entries(product.options)) {
    const add = (message: string) => issues.push({ option: key, message });
    switch (option.type) {
      case 'select': {
        if (option.choices.length === 0) add('select option has no choices');
        const ids = new Set(option.choices.map((c) => c.id));
        if (ids.size !== option.choices.length) add('choice ids must be unique');
        if (!ids.has(option.default)) add(`default "${option.default}" is not one of the choices`);
        break;
      }
      case 'color':
        if (!/^#[0-9a-f]{6}$/i.test(option.default)) add('default must be a #rrggbb colour');
        break;
      case 'text':
        if (!(option.maxLength > 0)) add('maxLength must be positive');
        if (Array.from(option.default).length > option.maxLength) add('default exceeds maxLength');
        break;
      case 'range':
        if (!(option.max > option.min)) add('max must be greater than min');
        if (!(option.step > 0)) add('step must be positive');
        if (option.default < option.min || option.default > option.max) add('default is outside [min, max]');
        break;
    }
  }
  return issues;
}
