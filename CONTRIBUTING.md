# Contributing

Thanks for your interest in product-configurator! Bug reports, ideas and pull requests are welcome.

## Setup

Requirements: [Bun](https://bun.sh) ≥ 1.5 and Node ≥ 24.

```bash
git clone https://github.com/mikolajbrzostowski/product-3D-configurator.git
cd product-3D-configurator
bun install
bun run dev        # playground at http://localhost:5173
```

## Before opening a pull request

```bash
bun run typecheck
bun run test
bun run build
bun run check:pack   # tarball contains only dist + docs
bun run e2e          # optional locally, runs in CI; needs `bunx playwright install chromium` once
```

- Keep the library generic: nothing product-specific belongs in `src/viewer`, `src/core` or `src/configurator`.
- Add or update unit tests for behaviour changes; add JSDoc to new public exports.
- Don't add bundled assets (fonts, textures, models) to the published package; users supply their own.
- Note user-visible changes in `CHANGELOG.md` under "Unreleased".
- For larger changes, please open an issue first so we can agree on the approach.

## Reporting bugs

Use the bug template and include versions of `react`, `three`, `@react-three/fiber`, your browser, and
a minimal reproduction (a StackBlitz or repo link is ideal).

## License

By contributing you agree that your contributions are licensed under the [MIT License](LICENSE).
