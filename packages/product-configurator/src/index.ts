/**
 * product-configurator — a lightweight, extensible 3D product configurator for React.
 *
 * Main entry: configuration core, generic viewer and configurator UI.
 * The ceramic mug reference product lives in `product-configurator/mug`.
 * Default styles: `import 'product-configurator/styles.css'`.
 */

// Configuration core (no React / Three.js)
export {
  defineProduct,
  checkProductDefinition,
  type Choice,
  type ColorOption,
  type ColorPreset,
  type ConfigurationValues,
  type DefinitionIssue,
  type OptionDefinition,
  type OptionMap,
  type OptionType,
  type OptionValue,
  type ProductDefinition,
  type RangeOption,
  type SelectOption,
  type TextOption,
  type ValueOf,
  type ValuesOf,
} from './core/definition.js';
export {
  coerceOptionValue,
  configurationsEqual,
  createConfiguration,
  getDefaultValue,
  normalizeConfiguration,
  normalizeHexColor,
  parseConfiguration,
  serializeConfiguration,
  setOptionValue,
  snapToRange,
  validateConfiguration,
  type Configuration,
  type ConfigurationOf,
  type ValidationIssue,
  type ValidationResult,
} from './core/configuration.js';

// Generic viewer
export {
  ProductViewer,
  useFrameOnChange,
  type ProductModel,
  type ProductModelProps,
  type ProductViewerProps,
} from './viewer/ProductViewer.js';
export type { OrbitSettings } from './viewer/Studio.js';
export { ErrorBoundary } from './viewer/ErrorBoundary.js';

// Configurator
export { ProductConfigurator, type ProductConfiguratorProps } from './configurator/ProductConfigurator.js';
export {
  useConfiguration,
  type ConfigurationState,
  type UseConfigurationOptions,
} from './configurator/useConfiguration.js';
export {
  ColorControl,
  DefaultControls,
  OptionControl,
  RangeControl,
  SelectControl,
  TextControl,
  type ControlsProps,
  type OptionComponents,
  type OptionControlProps,
} from './configurator/controls/controls.js';

// Text rendering utilities (useful for custom products)
export {
  layoutText,
  type TextLayout,
  type TextLayoutLine,
  type TextLayoutOptions,
} from './text/layout.js';
export { loadFont, type FontDefinition } from './text/fonts.js';
export { useCanvasTextTexture, type CanvasTextOptions } from './text/useCanvasTextTexture.js';
