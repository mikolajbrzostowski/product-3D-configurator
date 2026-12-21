# product-configurator

[![CI](https://github.com/mikolajbrzostowski/product-3D-configurator/actions/workflows/ci.yml/badge.svg)](https://github.com/mikolajbrzostowski/product-3D-configurator/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/product-configurator)](https://www.npmjs.com/package/product-configurator)
[![license](https://img.shields.io/npm/l/product-configurator)](LICENSE)
[![types](https://img.shields.io/npm/types/product-configurator)](https://www.npmjs.com/package/product-configurator)

A lightweight, open-source 3D product configurator for React, built on
[Three.js](https://threejs.org), [React Three Fiber](https://r3f.docs.pmnd.rs) and
[Drei](https://drei.docs.pmnd.rs).

It ships a procedural **ceramic mug** as its reference product: customers pick a shape and glaze,
add their own text, choose font, colour and size, and see the result live in 3D. Other products plug
in by writing a single React Three Fiber component.

**[Live demo](https://product-3d-configurator.mikolaj-brzostowski.workers.dev)**

[![Mug configurator playground: shape, glaze, text and font controls next to a 3D speckled mug](https://raw.githubusercontent.com/mikolajbrzostowski/product-3D-configurator/main/docs/images/playground.png)](https://product-3d-configurator.mikolaj-brzostowski.workers.dev)

- **Typed, serializable state** — configurations are plain JSON (`{ productId, values }`) with
  normalization and validation helpers.
- **Generic viewer** — studio lighting, soft shadows, orbit and zoom, automatic framing,
  render-on-demand, resource cleanup. No product-specific code.
- **Drop-in or headless** — use the complete `<ProductConfigurator>` or build your own UI with
  `useConfiguration` + `<ProductViewer>`.
- **Your assets** — glazes, textures, fonts and shapes are supplied by your app; none are bundled.
- **Small** — ~15 kB gzipped, React and Three.js are peer dependencies.

> Glaze previews are an approximation rendered with physically based materials. They are not a
> photorealistic simulation, and every handmade piece will differ.

## Installation

```bash
npm install product-configurator react react-dom three @react-three/fiber @react-three/drei
```

Peer dependency ranges: `react` / `react-dom` 19.0–19.3, `three` ≥ 0.160, `@react-three/fiber` 9,
`@react-three/drei` 10. The package is ESM-only and ships TypeScript declarations.

## Quick start

```tsx
import { useState } from 'react';
import { createConfiguration, ProductConfigurator } from 'product-configurator';
import { basicFonts, basicGlazes, createMugProduct, MugModel } from 'product-configurator/mug';
import 'product-configurator/styles.css';

const resources = { glazes: basicGlazes, fonts: basicFonts };
const mug = createMugProduct(resources);

export function MugDesigner() {
  const [configuration, setConfiguration] = useState(() => createConfiguration(mug));

  return (
    <div style={{ height: 640 }}>
      <ProductConfigurator
        product={mug}
        model={MugModel}
        resources={resources}
        value={configuration}
        onChange={setConfiguration}
      />
    </div>
  );
}
```

`configuration` is always valid and serializable:

```json
{
  "productId": "ceramic-mug",
  "values": { "shape": "classic", "glaze": "cream", "text": "", "font": "serif", "textColor": "#1d1c1a", "textSize": 45 }
}
```

## Using your own glazes, fonts and shapes

```ts
import { classicProfile, createMugProduct, defaultMugProfiles, type MugResources } from 'product-configurator/mug';

const resources: MugResources = {
  glazes: [
    { id: 'oat', label: 'Speckled oat', color: '#e6d9c3', roughness: 0.4, clearcoat: 0.7,
      mapUrl: '/textures/oat-speckle.jpg', normalMapUrl: '/textures/oat-normal.jpg', textureRepeat: [3, 1] },
    { id: 'cobalt', label: 'Cobalt', color: '#27467a', roughness: 0.2, clearcoat: 1 },
  ],
  fonts: [
    // Loaded with the FontFace API before any text is drawn.
    { id: 'hand', label: 'Handwritten', family: 'Caveat', url: '/fonts/caveat.woff2', fallback: 'cursive' },
    // Or a font already declared with @font-face in your CSS.
    { id: 'serif', label: 'Serif', family: 'Fraunces', fallback: 'serif' },
  ],
  shapes: [
    classicProfile({ id: 'espresso', label: 'Espresso', height: 0.062, radius: 0.031 }),
    ...defaultMugProfiles,
  ],
};

const mug = createMugProduct(resources, { maxTextLength: 20, defaults: { glaze: 'oat' } });
```

A texture that fails to load falls back to the plain glaze colour and is reported through `onError`.

## API

### Main entry — `product-configurator`

| Export | Description |
| --- | --- |
| `ProductConfigurator` | Viewer + generated controls. Props: `product`, `model`, `resources`, `value` / `defaultValue`, `onChange`, `controls`, `optionComponents`, `viewerProps`, `onError`. |
| `ProductViewer` | Standalone 3D viewer. Props: `model`, `values`, `resources`, `orbit`, `shadows`, `environment`, `frameKey`, `fov`, `cameraDirection`, `onError`, `fallback`, `ariaLabel`, `children`. |
| `useConfiguration(product, { value, defaultValue, onChange })` | Headless state: `{ configuration, values, setValue, replace, reset }`. |
| `useFrameOnChange(key)` | Call inside a model to re-frame the camera when its size changes. |
| `defineProduct(definition)` | Declares a product with literal type inference (`ValuesOf<typeof product>`). |
| `createConfiguration`, `normalizeConfiguration`, `validateConfiguration`, `setOptionValue`, `serializeConfiguration`, `parseConfiguration`, `configurationsEqual` | Pure configuration helpers (no React). |
| `checkProductDefinition` | Detects inconsistent definitions (bad defaults, empty choices, …). |
| `DefaultControls`, `SelectControl`, `ColorControl`, `TextControl`, `RangeControl`, `OptionControl` | Default UI building blocks. |
| `layoutText`, `loadFont`, `useCanvasTextTexture` | Text utilities for custom products. |
| `ErrorBoundary` | Small error boundary used around models and assets. |

Option types: `select` (choices), `color` (`#rrggbb`, optional presets), `text` (`maxLength`,
optional `multiline`), `range` (`min`, `max`, `step`).

### Mug entry — `product-configurator/mug`

| Export | Description |
| --- | --- |
| `createMugProduct(resources, settings?)` | Builds the mug definition; glaze, font and shape choices come from `resources`. |
| `MugModel` | The React Three Fiber mug component. |
| `basicGlazes`, `basicFonts` | Neutral defaults (colour-only glazes, system fonts). |
| `classicProfile`, `roundedProfile`, `taperedProfile`, `defaultMugProfiles` | Shape factories with configurable height, radius, wall thickness, handle and print area. |
| `createBodyGeometry`, `createHandleGeometry`, `createPrintBandGeometry`, … | Pure geometry builders. |

### Styles

`import 'product-configurator/styles.css'` for the default look. Theme it with CSS custom
properties on `.pc-configurator`: `--pc-accent`, `--pc-text`, `--pc-muted`, `--pc-border`,
`--pc-surface`, `--pc-surface-alt`, `--pc-radius`, `--pc-font`, `--pc-focus`.

## Custom UI

Replace one control type:

```tsx
<ProductConfigurator product={mug} model={MugModel} resources={resources}
  optionComponents={{ range: MySlider }} />
```

Replace the whole panel (reusing pieces of the default one):

```tsx
function Panel(props: ControlsProps<MugProduct>) {
  return (<><h2>Design your mug</h2><DefaultControls {...props} /></>);
}
<ProductConfigurator product={mug} model={MugModel} resources={resources} controls={Panel} />
```

Or go fully headless:

```tsx
function MyConfigurator() {
  const { values, setValue } = useConfiguration(mug);
  return (
    <>
      <ProductViewer model={MugModel} values={values} resources={resources} orbit={{ autoRotate: true }} />
      <input value={values.text} onChange={(e) => setValue('text', e.target.value)} />
    </>
  );
}
```

## Adding a product

A product is a data definition plus a React Three Fiber component that receives
`{ values, resources }`. Rest the model on `y = 0`; any scale works, because lighting, shadows and
framing adapt to its measured size.

```tsx
import { defineProduct, ProductConfigurator, useFrameOnChange, type ProductModelProps, type ValuesOf } from 'product-configurator';

const vase = defineProduct({
  id: 'vase',
  options: {
    height: { type: 'range', label: 'Height', min: 0.15, max: 0.4, step: 0.01, default: 0.25 },
    color: { type: 'color', label: 'Colour', default: '#c8b49a' },
  },
});

function VaseModel({ values }: ProductModelProps<ValuesOf<typeof vase>>) {
  useFrameOnChange(values.height); // re-frame when the size changes
  return (
    <mesh position-y={values.height / 2} castShadow>
      <cylinderGeometry args={[0.06, 0.05, values.height, 64]} />
      <meshPhysicalMaterial color={values.color} roughness={0.4} clearcoat={0.6} />
    </mesh>
  );
}

<ProductConfigurator product={vase} model={VaseModel} resources={null} />;
```

## Local development

Requirements: [Bun](https://bun.sh) ≥ 1.5 and Node ≥ 24.

```bash
bun install
bun run dev          # playground at http://localhost:5173
bun run test             # unit tests (Vitest)
bun run typecheck    # strict TypeScript across workspaces
bun run build        # library + playground production builds
bun run e2e          # pack the library, install it into examples/consumer, build, Playwright smoke test
```

The first `bun run e2e` needs Playwright's Chromium: `cd examples/consumer && bunx playwright install chromium`.

Repository layout:

```
packages/product-configurator   the library (src/core, viewer, configurator, text, mug)
apps/playground                 demo app (consumes the library from source)
examples/consumer               standalone app installing the packed tarball + smoke test
docs/                           specification, architecture, implementation plan
```

## Current limitations

- One printable area per mug, wrapping the front; no image or logo upload.
- Glaze rendering is approximate; no simulation of glaze pooling, drips or firing variation.
- Procedural geometry only (no GLTF models yet); handmade irregularities are not modelled.
- Text is a canvas texture (2048 px wide) — very small text at extreme zoom softens.
- ESM only; React 19 only.
- Default controls are English-only.

## Roadmap

- GLTF/GLB product models alongside procedural ones
- Image/logo personalization and multiple print areas
- Screenshot export for order confirmations
- Price and option-constraint hooks
- URL state helpers and i18n for default controls
- Visual regression tests per shape

## License

[MIT](LICENSE). Third-party notices: [THIRD_PARTY.md](THIRD_PARTY.md).
