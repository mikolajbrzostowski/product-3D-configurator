/**
 * product-configurator/mug — the ceramic mug reference product.
 *
 * @example
 * import { createMugProduct, MugModel, basicGlazes, basicFonts } from 'product-configurator/mug';
 * const resources = { glazes: basicGlazes, fonts: basicFonts };
 * const mug = createMugProduct(resources);
 * <ProductConfigurator product={mug} model={MugModel} resources={resources} />
 */
export { MugModel } from './MugModel.js';
export {
  createMugProduct,
  defaultTextColors,
  type MugOptions,
  type MugProduct,
  type MugProductSettings,
  type MugValues,
} from './product.js';
export { basicFonts, basicGlazes, type GlazePreset, type MugResources } from './glaze.js';
export {
  classicProfile,
  defaultMugProfiles,
  roundedProfile,
  taperedProfile,
  type HandleSpec,
  type MugProfile,
  type PrintAreaSpec,
  type ProfileParams,
} from './profiles.js';
export {
  buildBodyProfile,
  createBodyGeometry,
  createHandleGeometry,
  createPrintBandGeometry,
  innerRadiusAt,
  outerRadiusAt,
  printAreaSize,
  type MugDetail,
} from './geometry.js';
