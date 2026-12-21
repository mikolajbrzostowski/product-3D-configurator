# Architecture

## Overview

```
┌──────────────────────── product-configurator ─────────────────────────┐
│                                                                        │
│  core/            pure TypeScript: definitions, configuration state    │
│     ▲                                                                  │
│  configurator/    React: ProductConfigurator, useConfiguration,        │
│     │             default controls ──────────────┐                     │
│     │                                            ▼                     │
│  viewer/          React Three Fiber: ProductViewer, studio, framing    │
│                          ▲ renders `model` component                   │
│  text/            canvas text layout + texture hook, font loading      │
│                          ▲                                             │
│  mug/ (subpath)   reference product: definition factory, profiles,     │
│                   procedural geometry, glaze materials, MugModel       │
└────────────────────────────────────────────────────────────────────────┘
```

Dependencies only point downwards/inwards: `core` imports nothing; `viewer` knows nothing about
options; `configurator` composes `core` + `viewer`; `mug` uses `core` + `text` and is published as a
separate entry point (`product-configurator/mug`) so a consumer building another product never
loads mug code.

## Key decisions

| # | Decision | Why |
|---|----------|-----|
| D1 | **A product = data definition + React Three Fiber component.** | The component *is* the extension point. It is idiomatic R3F, fully typed and needs no registry or DSL. |
| D2 | Configuration is `{ productId, values }` of primitives only. | Trivially serializable to JSON, URL, localStorage or an order line. |
| D3 | `defineProduct` uses const type parameters to infer the value type of every option. | Type-safe `values.shape === 'classic'` without codegen. |
| D4 | Normalize instead of reject on input. | Configurations from storage or URLs may be stale; we always render something valid and expose `validateConfiguration` for strict checks. |
| D5 | Resources (glazes, fonts, textures) are passed in, never bundled. | Keeps business assets out of the package and lets shops swap them freely. |
| D6 | Glaze/font *choices* are derived from resources (`createMugProduct(resources)`). | Single source of truth; no mismatched IDs between definition and resources. |
| D7 | Text is drawn on a separate lathe "print band" whose UVs span the printable area. | The texture follows curvature exactly on every profile, with no decal projection or raycasting. |
| D8 | Render on demand (`frameloop="demand"`). | Idle configurators cost zero GPU; important on mobile and battery. |
| D9 | Lighting via drei `Environment` built from `Lightformer`s. | Studio-quality reflections without downloading HDR files from a CDN. |
| D10 | Library build = Vite lib mode (ESM) + `tsc --emitDeclarationOnly`. | Smallest toolchain; no compiler-API plugins that lag behind TypeScript releases. |
| D11 | All React/Three packages are `peerDependencies` and externalized. | Avoids duplicate React or Three.js instances in consumers. |

## Modules

### core (`src/core`)
- `definition.ts` — option types (`SelectOption`, `ColorOption`, `TextOption`, `RangeOption`),
  `ProductDefinition`, `defineProduct`, value type helpers (`ValuesOf`).
- `configuration.ts` — `createConfiguration`, `normalizeConfiguration`, `validateConfiguration`,
  `setOptionValue`, `serializeConfiguration`, `parseConfiguration`.

### viewer (`src/viewer`)
- `ProductViewer` — owns the `<Canvas>`. Props: `model`, `values`, `resources`, `camera`,
  `controls`, `shadows`, `background`, `onError`, `className`, `style`, `children` (extra scene
  content).
- `Studio` — lights, environment, contact shadow.
- `ModelBoundary` — error boundary that reports failures and renders nothing.
- Framing: drei `Bounds` fits the model once on mount and when `frameKey` changes.

### configurator (`src/configurator`)
- `useConfiguration(product, { value, defaultValue, onChange })` — controlled/uncontrolled state with
  normalization; returns `{ configuration, values, setValue, reset, replace }`.
- `ProductConfigurator` — layout = viewer + controls panel. `controls` replaces the panel;
  `optionComponents` replaces individual control types.
- `controls/` — `SelectControl` (swatches or segmented buttons), `ColorControl`, `TextControl`,
  `RangeControl`, `DefaultControls`.

### text (`src/text`)
- `layout.ts` — pure `layoutText()` (wrapping, line height, shrink-to-fit) taking a `measure`
  function, so it is unit-testable without a canvas.
- `fonts.ts` — `loadFont(definition)`: registers `FontFace` from a URL if given, then awaits
  `document.fonts.load`. Cached per font; failures resolve to a fallback.
- `useCanvasTextTexture` — one canvas + `CanvasTexture` per mount, redrawn in place.

### mug (`src/mug`, entry `product-configurator/mug`)
- `profiles.ts` — `classic`, `rounded`, `tapered`: outer radius as a function of height + dimensions.
- `geometry.ts` — pure functions: `buildBodyProfile` (closed outline incl. wall thickness, rim, base),
  `createBodyGeometry`, `createHandleGeometry`, `createPrintBandGeometry`.
- `glaze.ts` — `GlazePreset`, `basicGlazes`, material application helpers.
- `product.ts` — `createMugProduct(resources)` → `ProductDefinition`.
- `MugModel.tsx` — the R3F component.

## Public API

```tsx
import { ProductConfigurator, ProductViewer, defineProduct, useConfiguration } from 'product-configurator';
import { createMugProduct, MugModel, basicGlazes, basicFonts } from 'product-configurator/mug';
import 'product-configurator/styles.css';

const resources = { glazes: basicGlazes, fonts: basicFonts };
const mug = createMugProduct(resources);

<ProductConfigurator product={mug} model={MugModel} resources={resources}
                     value={config} onChange={setConfig} />

<ProductViewer model={MugModel} values={config.values} resources={resources} />
```

`ProductViewer` takes `values` (not the full configuration) because the viewer is
definition-agnostic; `ProductConfigurator` deals in full configurations.

## Data flow

```
user input ─▶ control ─▶ setValue(key, v)
                           │ normalize (core)
                           ▼
           uncontrolled: internal state      controlled: onChange(config) ─▶ parent state ─▶ value prop
                           │                                                    │
                           └──────────────── configuration ◀────────────────────┘
                                              │ .values
                                              ▼
                              ProductViewer ─▶ model({ values, resources })
                                              │
           geometry (memo by shape) · material props (mutate) · canvas texture (redraw)
                                              │
                                         invalidate() ─▶ one frame rendered
```

Rendering updates are granular: shape changes rebuild geometry (old geometry disposed); glaze
changes mutate the existing material; text changes redraw the existing canvas and flag the texture.

## Extension points

1. **New product** — write `defineProduct({...})` and a component `({ values, resources }) => <mesh/>`.
2. **Custom controls** — `optionComponents={{ select: MySelect }}` or `controls={MyPanel}`.
3. **Fully custom UI** — `useConfiguration` + `ProductViewer` + your own components.
4. **Mug variants** — pass your own `shapes` (profiles), glazes, fonts to `createMugProduct`, or fork
   `MugModel`; viewer and configurator stay untouched.
5. **Scene additions** — `ProductViewer` children render inside the canvas.

## Trade-offs

- **Procedural vs. modelled mugs** — procedural geometry gives infinite variants with zero assets
  but cannot reproduce hand-thrown irregularities. GLTF support is a future enhancement.
- **Print band vs. decals** — the band is exact and cheap but supports one wrap-around area per
  product; multiple arbitrary areas would need decals.
- **Canvas text** — any web font, instant updates; resolution is bounded by texture size (2048 px).
- **Normalization** — silently fixes bad input; strictness is opt-in via `validateConfiguration`.
- **Glaze realism** — PBR presets approximate glazes; real glazes vary per firing. The UI must not
  claim photorealism.
- **ESM only** — all modern bundlers support it; CommonJS consumers are not supported.
