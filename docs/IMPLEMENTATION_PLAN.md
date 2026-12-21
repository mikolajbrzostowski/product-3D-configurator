# Implementation plan

Design history of the MVP: tasks in priority order, aiming for a working end-to-end mug
customization as early as possible. For what comes next, see the roadmap in the README.

## MVP

| # | Task | Depends on | Definition of done |
|---|------|-----------|--------------------|
| T1 | Repo scaffold: Bun workspaces, strict TS base config, Vitest, MIT license, docs | — | `bun install` works; docs committed |
| T2 | Configuration core: option types, `defineProduct`, create/normalize/validate/set/serialize | T1 | Unit tests for every function and option type pass; type inference tested with `expectTypeOf` |
| T3 | `ProductViewer`: canvas, studio lighting, environment, contact shadows, orbit controls, framing, demand rendering, error boundary | T1 | Renders an arbitrary test model in the playground; no product code inside `viewer/` |
| T4 | `useConfiguration` + `ProductConfigurator` + default controls + CSS | T2, T3 | Controlled and uncontrolled modes work; `onChange` emits full configuration; per-type and whole-panel overrides work |
| T5 | Mug geometry: profiles, closed body outline with wall thickness, handle, print band | T1 | Tests: outline closed, wall thickness respected, finite normals, UVs in [0,1], band inside printable area; all three shapes look right |
| T6 | Text: pure layout, font loading, canvas texture hook | T1 | Layout tests pass; text redraws once font is loaded; texture reused between edits |
| T7 | `MugModel` + glazes + `createMugProduct` | T5, T6, T2 | All options affect the preview; texture failure falls back gracefully; geometry/material/texture disposed |
| T8 | Playground: configurator page, custom-UI page with own resources, reset, JSON readout, responsive | T4, T7 | Works on desktop and mobile viewport with no console errors |
| T9 | Library build and package metadata | T7 | `npm pack` contains only `dist`, README, LICENSE; peers externalized; types resolve for `.` and `./mug` |
| T10 | Consumer example + Playwright smoke test against the tarball | T9 | `bun run e2e` green; `bun pm ls` shows single react/three/fiber |
| T11 | README, third-party notices, JSDoc on public exports | all | README covers install, quick start, API, extension, dev, limitations, roadmap |

Critical path: T1 → T2 → T4 → T7 → T8 → T9 → T10. T3, T5 and T6 can proceed in parallel with T2.

**Status (2026-12-21):** T1–T11 done. Verified by `bun run typecheck`, `bun run test` (57 unit tests),
`bun run build`, and `bun run e2e` (packed tarball installed into `examples/consumer`, single
React / Three.js / R3F instance, Playwright smoke test green).

## Future enhancements (not in MVP)

- Load GLTF/GLB product models alongside procedural ones.
- Multiple print areas, image/logo upload, text curvature presets (arc text).
- Screenshot / thumbnail export for order confirmation.
- Price calculation hooks and option constraints (e.g. glaze unavailable for a shape).
- URL-state helpers, i18n of default controls, accessibility audit of controls.
- Visual regression tests per shape.
- Optional CommonJS build if requested by users.
