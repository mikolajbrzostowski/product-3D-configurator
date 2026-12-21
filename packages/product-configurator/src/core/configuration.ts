/**
 * Configuration state: creation, normalization, validation and serialization.
 * All functions are pure and never mutate their inputs.
 */
import type {
  ColorOption,
  ConfigurationValues,
  OptionDefinition,
  OptionValue,
  ProductDefinition,
  RangeOption,
  TextOption,
  ValuesOf,
} from './definition.js';

/** A complete, JSON-serializable configuration of a product. */
export interface Configuration<V = ConfigurationValues> {
  /** The {@link ProductDefinition.id} this configuration belongs to. */
  readonly productId: string;
  /** One value per option of the product. */
  readonly values: V;
}

/** The typed configuration of a product definition. */
export type ConfigurationOf<P extends ProductDefinition> = Configuration<ValuesOf<P>>;

/** A problem found while validating a configuration. */
export interface ValidationIssue {
  /** The option key, or `undefined` for problems with the configuration as a whole. */
  readonly option?: string;
  readonly code: 'not-an-object' | 'wrong-product' | 'missing' | 'unknown-option' | 'invalid-type' | 'invalid-value';
  readonly message: string;
}

/** Result of {@link validateConfiguration}. */
export interface ValidationResult {
  readonly valid: boolean;
  readonly issues: readonly ValidationIssue[];
}

const HEX6 = /^#[0-9a-f]{6}$/i;
const HEX3 = /^#[0-9a-f]{3}$/i;
// Control characters except tab and newline.
const CONTROL_CHARS = /[\u0000-\u0008\u000b-\u001f\u007f]/g;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Expands `#rgb` to `#rrggbb` and lowercases; returns `undefined` for anything else. */
export function normalizeHexColor(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const v = value.trim();
  if (HEX6.test(v)) return v.toLowerCase();
  if (HEX3.test(v)) {
    const [r, g, b] = v.slice(1);
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return undefined;
}

function decimals(n: number): number {
  const s = String(n);
  const i = s.indexOf('.');
  return i === -1 ? 0 : s.length - i - 1;
}

/** Clamps to `[min, max]` and snaps to the nearest `step` (relative to `min`). */
export function snapToRange(value: number, option: Pick<RangeOption, 'min' | 'max' | 'step'>): number {
  const { min, max, step } = option;
  const clamped = Math.min(max, Math.max(min, value));
  const snapped = min + Math.round((clamped - min) / step) * step;
  const precision = Math.max(decimals(step), decimals(min));
  return Number(Math.min(max, snapped).toFixed(precision));
}

function sanitizeText(value: string, option: TextOption): string {
  let text = value.replace(CONTROL_CHARS, '');
  if (!option.multiline) text = text.replace(/[\r\n\t]+/g, ' ');
  // Truncate by code points so emoji and other astral characters are never split.
  const chars = Array.from(text);
  return chars.length > option.maxLength ? chars.slice(0, option.maxLength).join('') : text;
}

function normalizeColor(value: unknown, option: ColorOption): string | undefined {
  const color = normalizeHexColor(value);
  if (color === undefined) return undefined;
  if (option.allowCustom === false && option.presets) {
    return option.presets.some((p) => p.value.toLowerCase() === color) ? color : undefined;
  }
  return color;
}

/**
 * Coerces a raw value into a valid value for `option`, or returns `undefined` when that is not
 * possible (callers then fall back to the default).
 */
export function coerceOptionValue(option: OptionDefinition, raw: unknown): OptionValue | undefined {
  switch (option.type) {
    case 'select':
      return typeof raw === 'string' && option.choices.some((c) => c.id === raw) ? raw : undefined;
    case 'color':
      return normalizeColor(raw, option);
    case 'text':
      return typeof raw === 'string' ? sanitizeText(raw, option) : undefined;
    case 'range': {
      const n = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN;
      return Number.isFinite(n) ? snapToRange(n, option) : undefined;
    }
  }
}

/** Returns the default value of an option. */
export function getDefaultValue(option: OptionDefinition): OptionValue {
  return option.default;
}

function normalizeValues<P extends ProductDefinition>(product: P, raw: Record<string, unknown>): ValuesOf<P> {
  const values: Record<string, OptionValue> = {};
  for (const [key, option] of Object.entries(product.options)) {
    values[key] = coerceOptionValue(option, raw[key]) ?? getDefaultValue(option);
  }
  return values as ValuesOf<P>;
}

/**
 * Creates a configuration from the product defaults, optionally overridden by `values`.
 * Invalid overrides are replaced by defaults.
 */
export function createConfiguration<P extends ProductDefinition>(
  product: P,
  values: Partial<Record<keyof P['options'], unknown>> = {},
): ConfigurationOf<P> {
  return { productId: product.id, values: normalizeValues(product, values as Record<string, unknown>) };
}

/**
 * Turns any input (a stored configuration, a values object, garbage) into a valid configuration.
 * Accepts either `{ productId, values }` or a bare values object. Unknown keys are dropped,
 * missing or invalid values fall back to defaults, ranges are clamped, text is truncated.
 */
export function normalizeConfiguration<P extends ProductDefinition>(product: P, input: unknown): ConfigurationOf<P> {
  if (!isRecord(input)) return createConfiguration(product);
  const raw = isRecord(input.values) ? input.values : input;
  return { productId: product.id, values: normalizeValues(product, raw) };
}

/**
 * Strictly validates a configuration without modifying it. Use this to reject tampered or stale
 * data (e.g. before accepting an order); use {@link normalizeConfiguration} to repair it instead.
 */
export function validateConfiguration(product: ProductDefinition, input: unknown): ValidationResult {
  const issues: ValidationIssue[] = [];
  if (!isRecord(input) || !isRecord(input.values)) {
    return {
      valid: false,
      issues: [{ code: 'not-an-object', message: 'Configuration must be an object with a "values" object.' }],
    };
  }
  if (input.productId !== product.id) {
    issues.push({
      code: 'wrong-product',
      message: `Expected productId "${product.id}", got ${JSON.stringify(input.productId)}.`,
    });
  }
  const values = input.values;
  for (const [key, option] of Object.entries(product.options)) {
    const raw = values[key];
    if (raw === undefined) {
      issues.push({ option: key, code: 'missing', message: `Missing value for "${key}".` });
      continue;
    }
    const expectedType = option.type === 'range' ? 'number' : 'string';
    if (typeof raw !== expectedType) {
      issues.push({ option: key, code: 'invalid-type', message: `"${key}" must be a ${expectedType}.` });
      continue;
    }
    if (coerceOptionValue(option, raw) !== raw) {
      issues.push({ option: key, code: 'invalid-value', message: describeInvalid(key, option, raw) });
    }
  }
  for (const key of Object.keys(values)) {
    if (!(key in product.options)) {
      issues.push({ option: key, code: 'unknown-option', message: `Unknown option "${key}".` });
    }
  }
  return { valid: issues.length === 0, issues };
}

function describeInvalid(key: string, option: OptionDefinition, raw: unknown): string {
  switch (option.type) {
    case 'select':
      return `"${key}" must be one of: ${option.choices.map((c) => c.id).join(', ')}.`;
    case 'color':
      return `"${key}" must be a lowercase #rrggbb colour${option.allowCustom === false ? ' from the presets' : ''}.`;
    case 'text':
      return `"${key}" must be at most ${option.maxLength} characters without control characters.`;
    case 'range':
      return `"${key}" must be between ${option.min} and ${option.max} in steps of ${option.step} (got ${String(raw)}).`;
  }
}

/** Returns a new configuration with one option changed (and normalized). Unknown keys are ignored. */
export function setOptionValue<P extends ProductDefinition, K extends keyof P['options'] & string>(
  product: P,
  configuration: ConfigurationOf<P>,
  key: K,
  value: ValuesOf<P>[K] | unknown,
): ConfigurationOf<P> {
  const option = product.options[key];
  if (!option) return configuration;
  const next = coerceOptionValue(option, value) ?? configuration.values[key];
  if (next === configuration.values[key]) return configuration;
  return { productId: product.id, values: { ...configuration.values, [key]: next } };
}

/** Serializes a configuration to a JSON string. */
export function serializeConfiguration(configuration: Configuration<unknown>): string {
  return JSON.stringify(configuration);
}

/**
 * Parses a JSON string produced by {@link serializeConfiguration} and normalizes it against
 * `product`. Malformed JSON yields the default configuration.
 */
export function parseConfiguration<P extends ProductDefinition>(product: P, json: string): ConfigurationOf<P> {
  try {
    return normalizeConfiguration(product, JSON.parse(json));
  } catch {
    return createConfiguration(product);
  }
}

/** Shallow equality of two configurations' values. */
export function configurationsEqual(a: Configuration<unknown>, b: Configuration<unknown>): boolean {
  if (a === b) return true;
  if (a.productId !== b.productId) return false;
  const av = a.values as Record<string, unknown>;
  const bv = b.values as Record<string, unknown>;
  const keys = Object.keys(av);
  return keys.length === Object.keys(bv).length && keys.every((k) => av[k] === bv[k]);
}
