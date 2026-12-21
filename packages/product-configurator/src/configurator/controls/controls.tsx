import { useId, type ComponentType, type ReactNode } from 'react';
import { normalizeHexColor } from '../../core/configuration.js';
import type {
  ColorOption,
  OptionDefinition,
  OptionType,
  OptionValue,
  ProductDefinition,
  RangeOption,
  SelectOption,
  TextOption,
  ValuesOf,
} from '../../core/definition.js';

/** Props received by a control for a single option. */
export interface OptionControlProps<O extends OptionDefinition = OptionDefinition> {
  /** The option key in the product definition. */
  name: string;
  /** The option definition. */
  option: O;
  /** The current value. */
  value: O extends RangeOption ? number : string;
  /** Request a new value. It is normalized before being applied. */
  onChange: (value: O extends RangeOption ? number : string) => void;
}

/** Replacement components per option type, used by {@link DefaultControls}. */
export type OptionComponents = {
  select?: ComponentType<OptionControlProps<SelectOption>>;
  color?: ComponentType<OptionControlProps<ColorOption>>;
  text?: ComponentType<OptionControlProps<TextOption>>;
  range?: ComponentType<OptionControlProps<RangeOption>>;
};

/** Props received by a controls panel (the default one or a replacement passed as `controls`). */
export interface ControlsProps<P extends ProductDefinition = ProductDefinition> {
  product: P;
  values: ValuesOf<P>;
  setValue: <K extends keyof ValuesOf<P> & string>(key: K, value: ValuesOf<P>[K]) => void;
  reset: () => void;
  optionComponents?: OptionComponents | undefined;
}

function Field({ label, description, htmlFor, aside, children }: {
  label: string;
  description?: string | undefined;
  htmlFor?: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="pc-field">
      <div className="pc-field__header">
        {htmlFor ? (
          <label className="pc-field__label" htmlFor={htmlFor}>{label}</label>
        ) : (
          <span className="pc-field__label">{label}</span>
        )}
        {aside !== undefined && <span className="pc-field__aside">{aside}</span>}
      </div>
      {description && <p className="pc-field__description">{description}</p>}
      {children}
    </div>
  );
}

/** Default control for `select` options: colour swatches or segmented buttons (radio group). */
export function SelectControl({ name, option, value, onChange }: OptionControlProps<SelectOption>) {
  const id = useId();
  const swatches = option.display ? option.display === 'swatch' : option.choices.every((c) => c.swatch);
  const selected = option.choices.find((c) => c.id === value);
  return (
    <fieldset className="pc-field pc-fieldset">
      <legend className="pc-field__header">
        <span className="pc-field__label">{option.label}</span>
        {swatches && selected && <span className="pc-field__aside">{selected.label}</span>}
      </legend>
      {option.description && <p className="pc-field__description">{option.description}</p>}
      <div className={swatches ? 'pc-swatches' : 'pc-segmented'}>
        {option.choices.map((choice) => (
          <label
            key={choice.id}
            className={swatches ? 'pc-swatch' : 'pc-segment'}
            title={choice.description ?? choice.label}
          >
            <input
              type="radio"
              name={`${id}-${name}`}
              value={choice.id}
              checked={value === choice.id}
              onChange={() => onChange(choice.id)}
            />
            {swatches ? (
              <span className="pc-swatch__chip" style={{ background: choice.swatch }} aria-hidden="true" />
            ) : null}
            <span className={swatches ? 'pc-visually-hidden' : 'pc-segment__label'}>{choice.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Default control for `color` options: preset swatches plus an optional custom colour picker. */
export function ColorControl({ name, option, value, onChange }: OptionControlProps<ColorOption>) {
  const id = useId();
  const presets = option.presets ?? [];
  const preset = presets.find((p) => normalizeHexColor(p.value) === value);
  return (
    <fieldset className="pc-field pc-fieldset">
      <legend className="pc-field__header">
        <span className="pc-field__label">{option.label}</span>
        <span className="pc-field__aside">{preset?.label ?? value}</span>
      </legend>
      <div className="pc-swatches">
        {presets.map((p) => (
          <label key={p.value} className="pc-swatch pc-swatch--small" title={p.label}>
            <input
              type="radio"
              name={`${id}-${name}`}
              value={p.value}
              checked={normalizeHexColor(p.value) === value}
              onChange={() => onChange(p.value)}
            />
            <span className="pc-swatch__chip" style={{ background: p.value }} aria-hidden="true" />
            <span className="pc-visually-hidden">{p.label}</span>
          </label>
        ))}
        {option.allowCustom !== false && (
          <label className="pc-swatch pc-swatch--small pc-swatch--custom" title="Custom colour">
            <input type="color" value={value} onChange={(e) => onChange(e.target.value)} />
            <span className="pc-visually-hidden">Custom colour</span>
          </label>
        )}
      </div>
    </fieldset>
  );
}

/** Default control for `text` options, with a character counter. */
export function TextControl({ option, value, onChange }: OptionControlProps<TextOption>) {
  const id = useId();
  const count = Array.from(value).length;
  const common = {
    id,
    className: 'pc-input',
    value,
    maxLength: option.maxLength,
    placeholder: option.placeholder,
    spellCheck: false,
  };
  return (
    <Field label={option.label} description={option.description} htmlFor={id} aside={`${count}/${option.maxLength}`}>
      {option.multiline ? (
        <textarea {...common} rows={2} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input {...common} type="text" autoComplete="off" onChange={(e) => onChange(e.target.value)} />
      )}
    </Field>
  );
}

/** Default control for `range` options. */
export function RangeControl({ option, value, onChange }: OptionControlProps<RangeOption>) {
  const id = useId();
  const display = `${value}${option.unit ?? ''}`;
  return (
    <Field label={option.label} description={option.description} htmlFor={id} aside={<output htmlFor={id}>{display}</output>}>
      <input
        id={id}
        className="pc-range"
        type="range"
        min={option.min}
        max={option.max}
        step={option.step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </Field>
  );
}

const DEFAULT_COMPONENTS: Required<OptionComponents> = {
  select: SelectControl,
  color: ColorControl,
  text: TextControl,
  range: RangeControl,
};

/** Renders the control for a single option, honouring `optionComponents` overrides. */
export function OptionControl({ name, option, value, onChange, components }: {
  name: string;
  option: OptionDefinition;
  value: OptionValue;
  onChange: (value: OptionValue) => void;
  components?: OptionComponents | undefined;
}) {
  const type: OptionType = option.type;
  const C = (components?.[type] ?? DEFAULT_COMPONENTS[type]) as ComponentType<OptionControlProps>;
  return <C name={name} option={option} value={value as never} onChange={onChange as never} />;
}

/** The default controls panel: one control per option, in definition order, plus a reset button. */
export function DefaultControls<P extends ProductDefinition>({ product, values, setValue, reset, optionComponents }: ControlsProps<P>) {
  const vals = values as Record<string, OptionValue>;
  return (
    <form className="pc-controls" onSubmit={(e) => e.preventDefault()}>
      {Object.entries(product.options).map(([key, option]) => (
        <OptionControl
          key={key}
          name={key}
          option={option}
          value={vals[key] ?? option.default}
          onChange={(v) => setValue(key as keyof ValuesOf<P> & string, v as ValuesOf<P>[keyof ValuesOf<P> & string])}
          components={optionComponents}
        />
      ))}
      <button type="button" className="pc-button pc-button--ghost" onClick={reset}>
        Reset to defaults
      </button>
    </form>
  );
}
