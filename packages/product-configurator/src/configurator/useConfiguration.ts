import { useCallback, useMemo, useRef, useState } from 'react';
import {
  createConfiguration,
  normalizeConfiguration,
  setOptionValue,
  type ConfigurationOf,
} from '../core/configuration.js';
import type { ProductDefinition, ValuesOf } from '../core/definition.js';

/** Options of {@link useConfiguration}. */
export interface UseConfigurationOptions<P extends ProductDefinition> {
  /** Controlled configuration. When set, the hook never stores state itself. */
  value?: ConfigurationOf<P> | undefined;
  /** Initial configuration for uncontrolled usage (may be partial or stale; it is normalized). */
  defaultValue?: unknown;
  /** Called with the complete, normalized configuration after every change. */
  onChange?: ((configuration: ConfigurationOf<P>) => void) | undefined;
}

/** Return value of {@link useConfiguration}. */
export interface ConfigurationState<P extends ProductDefinition> {
  /** The current, always valid configuration. */
  configuration: ConfigurationOf<P>;
  /** Shortcut for `configuration.values`. */
  values: ValuesOf<P>;
  /** Change a single option. Invalid values are ignored. */
  setValue: <K extends keyof ValuesOf<P> & string>(key: K, value: ValuesOf<P>[K]) => void;
  /** Replace the whole configuration (normalized). */
  replace: (configuration: unknown) => void;
  /** Restore the product defaults. */
  reset: () => void;
}

/**
 * Headless configuration state for a product. Supports controlled (`value` + `onChange`) and
 * uncontrolled (`defaultValue`) usage. Use it to build a completely custom configurator UI around
 * {@link ProductViewer}.
 */
export function useConfiguration<P extends ProductDefinition>(
  product: P,
  options: UseConfigurationOptions<P> = {},
): ConfigurationState<P> {
  const { value, defaultValue, onChange } = options;
  const controlled = value !== undefined;

  const [internal, setInternal] = useState<ConfigurationOf<P>>(() =>
    defaultValue === undefined ? createConfiguration(product) : normalizeConfiguration(product, defaultValue),
  );

  // Normalize controlled input (it may come from storage) and re-validate internal state if the
  // product definition changes.
  const source = controlled ? value : internal;
  const configuration = useMemo(() => normalizeConfiguration(product, source), [product, source]);

  // Latest state, so several updates in the same tick build on each other.
  const latest = useRef(configuration);
  latest.current = configuration;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const commit = useCallback(
    (next: ConfigurationOf<P>) => {
      if (next === latest.current) return;
      latest.current = next;
      if (!controlled) setInternal(next);
      onChangeRef.current?.(next);
    },
    [controlled],
  );

  const setValue = useCallback(
    <K extends keyof ValuesOf<P> & string>(key: K, v: ValuesOf<P>[K]) => {
      commit(setOptionValue(product, latest.current, key, v));
    },
    [commit, product],
  );

  const replace = useCallback(
    (next: unknown) => commit(normalizeConfiguration(product, next)),
    [commit, product],
  );

  const reset = useCallback(() => commit(createConfiguration(product)), [commit, product]);

  return { configuration, values: configuration.values, setValue, replace, reset };
}
