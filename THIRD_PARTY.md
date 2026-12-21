# Third-party notices

## Runtime peer dependencies (not bundled)

| Package | License |
| --- | --- |
| react, react-dom | MIT |
| three | MIT |
| @react-three/fiber | MIT |
| @react-three/drei | MIT |

The published `product-configurator` package bundles no third-party code or assets.

## Playground assets (not published)

The playground (`apps/playground`) loads fonts from these npm packages, all licensed under the
[SIL Open Font License 1.1](https://openfontlicense.org):

| Font | Package | Designer |
| --- | --- | --- |
| Fraunces | `@fontsource/fraunces` | Undercase Type |
| Inter | `@fontsource/inter` | Rasmus Andersson |
| Caveat | `@fontsource/caveat` | Impallari Type |
| Pacifico | `@fontsource/pacifico` | Vernon Adams, Jacques Le Bailly, Botjo Nikoltchev, Ani Petrova |
| Space Mono | `@fontsource/space-mono` | Colophon Foundry |

Glaze textures in the playground are generated procedurally at runtime (`apps/playground/src/resources.ts`);
no image files are used. Lighting uses a procedural environment; no HDR files are downloaded.
