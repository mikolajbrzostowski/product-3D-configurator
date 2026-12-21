import type { ComponentType, CSSProperties } from 'react';
import type { ConfigurationOf } from '../core/configuration.js';
import type { ProductDefinition, ValuesOf } from '../core/definition.js';
import { ProductViewer, type ProductModel, type ProductViewerProps } from '../viewer/ProductViewer.js';
import { DefaultControls, type ControlsProps, type OptionComponents } from './controls/controls.js';
import { useConfiguration } from './useConfiguration.js';

/** Props of {@link ProductConfigurator}. */
export interface ProductConfiguratorProps<P extends ProductDefinition, R> {
  /** The product definition (options and defaults). */
  product: P;
  /** The React Three Fiber component that renders the product. */
  model: ProductModel<ValuesOf<P>, R>;
  /** Resources passed to the model (materials, fonts, textures). */
  resources: R;
  /** Controlled configuration. Pair with `onChange`. */
  value?: ConfigurationOf<P>;
  /** Initial configuration when uncontrolled. May be partial; it is normalized. */
  defaultValue?: unknown;
  /** Receives the complete, serializable configuration after every change. */
  onChange?: (configuration: ConfigurationOf<P>) => void;
  /** Replace the whole controls panel. */
  controls?: ComponentType<ControlsProps<P>>;
  /** Replace the default control of individual option types. */
  optionComponents?: OptionComponents;
  /** Extra props for the embedded {@link ProductViewer}. */
  viewerProps?: Partial<Omit<ProductViewerProps<ValuesOf<P>, R>, 'model' | 'values' | 'resources'>>;
  /** Called when the model or an asset fails to load. */
  onError?: (error: Error) => void;
  className?: string;
  style?: CSSProperties;
}

/**
 * A complete configurator: 3D preview plus a controls panel generated from the product definition.
 * Import `product-configurator/styles.css` for the default look.
 *
 * @example
 * const [config, setConfig] = useState(() => createConfiguration(mug));
 * <ProductConfigurator product={mug} model={MugModel} resources={resources} value={config} onChange={setConfig} />
 */
export function ProductConfigurator<P extends ProductDefinition, R>(props: ProductConfiguratorProps<P, R>) {
  const { product, model, resources, value, defaultValue, onChange, controls: Controls = DefaultControls, optionComponents, viewerProps, onError, className, style } = props;
  const { values, setValue, reset } = useConfiguration(product, { value, defaultValue, onChange });

  return (
    <div className={['pc-configurator', className].filter(Boolean).join(' ')} style={style}>
      <div className="pc-configurator__viewer">
        <ProductViewer
          model={model}
          values={values}
          resources={resources}
          {...(onError ? { onError } : {})}
          {...viewerProps}
        />
      </div>
      <div className="pc-configurator__panel">
        <Controls product={product} values={values} setValue={setValue} reset={reset} optionComponents={optionComponents} />
      </div>
    </div>
  );
}
