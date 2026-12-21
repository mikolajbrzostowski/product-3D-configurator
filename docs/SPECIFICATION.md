# Specification — product-configurator MVP

## Problem statement

Small makers who sell customizable physical products (the first case: handmade ceramic mugs) need a
way for customers to *see* their customization before ordering. Existing 3D configurator platforms
are paid SaaS, heavy, or require hand-built 3D assets for every variant. Static mock-up images do
not scale to free-form personalization such as custom text.

We need a small, open-source, self-hosted React component library that renders an interactive 3D
preview of a product, exposes typed and serializable configuration state, and ships a ready-made
ceramic mug product that a shop can drop into its website.

## Users

- **Shop customer** — chooses mug shape, glaze, and personal text; rotates and zooms the preview.
- **Shop developer** — embeds the configurator, supplies the shop's own glazes, textures and fonts,
  persists the configuration with an order, optionally builds a custom UI.
- **Product developer** (future) — adds a new product by writing a React Three Fiber model component.

## MVP requirements

### R1 Configuration core
- R1.1 Products are described by a typed, JSON-serializable `ProductDefinition`.
- R1.2 Supported option types: `select`, `color`, `text`, `range`. No others.
- R1.3 A configuration is a plain JSON object: `{ productId, values }`.
- R1.4 Configurations can be created from defaults, normalized (invalid → default, range clamped and
  snapped, text truncated, colors validated), validated with readable errors, and round-tripped
  through JSON.
- R1.5 The core has no dependency on React or Three.js.

### R2 Generic viewer
- R2.1 `ProductViewer` renders any supplied React Three Fiber model component.
- R2.2 It frames the camera on the model, provides orbit rotation and zoom with sensible limits,
  studio lighting, soft shadows and a responsive canvas.
- R2.3 It renders on demand (no continuous render loop while idle) and releases GPU resources on
  unmount.
- R2.4 It contains no product-specific code.
- R2.5 Asset failures inside the model are contained and reported through `onError`; the page does
  not crash.

### R3 Configurator component
- R3.1 `ProductConfigurator` accepts a product definition, a model, resources and an initial or
  controlled configuration.
- R3.2 It renders default controls for every option and updates the preview immediately.
- R3.3 `onChange` receives the complete serializable configuration.
- R3.4 Supports controlled (`value`) and uncontrolled (`defaultValue`) usage.
- R3.5 The default UI can be replaced per option type or as a whole panel; the viewer and the state
  hook are exported for fully custom interfaces.

### R4 Extension point
- R4.1 A product model is a React component receiving `{ values, resources }`.
- R4.2 No plugin registry, no geometry description language.

### R5 Ceramic mug reference product
- R5.1 Procedural geometry (Three.js `LatheGeometry`, `TubeGeometry`), no model files.
- R5.2 At least three profiles: classic cylinder, rounded (belly), tapered (conical).
- R5.3 Hollow body with realistic wall thickness, rounded rim, solid base.
- R5.4 Rounded handle attached to the body.
- R5.5 Correct normals and UVs.
- R5.6 Physically based glaze presets: base colour, roughness, clearcoat, optional colour/normal/
  roughness texture URLs, supplied by the consumer.
- R5.7 Custom text rendered via Canvas 2D into a texture that follows the mug curvature inside a
  predefined printable area, with configurable text, font family, font size and colour.
- R5.8 Fonts are loaded before text is drawn; fonts are supplied by the consumer.
- R5.9 The mug is replaceable without touching the viewer or configurator.

### R6 Distribution
- R6.1 Installable npm package `product-configurator`, ESM, with TypeScript declarations.
- R6.2 React, React DOM, Three.js, R3F and Drei are peer dependencies and never bundled.
- R6.3 No business-specific assets in the package.

### R7 Playground
- R7.1 Polished, responsive demo app with a large preview, all mug controls and reset.
- R7.2 Demonstrates an external app supplying its own resources and its own UI.

## Non-goals

Backend or database, authentication, catalog management, checkout or payments, pricing or
constraint engine, no-code editor, plugin infrastructure, CAD engine, AR/VR, multi-user
collaboration, photorealistic glaze simulation, image upload, multiple print areas, GLTF product
loading, screenshot/export, i18n.

## Acceptance criteria

1. `bun run typecheck`, `bun run test` and `bun run build` succeed from a clean clone.
2. The packed tarball installs into a separate Vite + React app (`examples/consumer`) with a single
   copy of `react`, `three` and `@react-three/fiber` (`bun pm ls`).
3. The consumer app type-checks, builds and passes a Playwright smoke test: a WebGL canvas renders,
   no console errors, and changing text and shape produces a new `onChange` configuration.
4. All three mug shapes can be selected interactively; text stays on the surface, on the front
   face (90° from the handle, visible when the handle points right), inside the printable area, on
   every shape.
5. Glazes and fonts are passed in by the consuming app (the playground uses its own font files and a
   generated texture).
6. A configuration serialized to JSON and loaded back produces the same preview.
7. A controlled `value` change from outside (e.g. Reset) updates both the controls and the preview.
8. A broken texture URL falls back to the plain glaze colour and reports an error, without a crash.
9. Unit tests cover configuration creation, normalization, validation, serialization, mug geometry
   invariants and text layout.
