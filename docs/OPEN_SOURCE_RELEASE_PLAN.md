# Open-source release plan

Audit date: 2026-12-21. Target: public GitHub repo + `product-configurator` on npm, v0.1.0.

## Audit summary

**Already good**
- MIT `LICENSE`, `THIRD_PARTY.md` (peer deps + OFL fonts), no bundled assets; all third-party deps are MIT/OFL.
- No secrets, tokens, absolute paths or personal data in tracked files (only the copyright holder name in `LICENSE`).
- `npm audit`: 0 vulnerabilities. Lockfile resolves only from registry.npmjs.org.
- 57 unit tests pass, typecheck passes, library builds, tarball is clean (29 files: `dist`, README, LICENSE, THIRD_PARTY).
- Package has `exports`, types, `sideEffects`, peer deps externalized; e2e consumer test exists.
- Git history is small (7 commits, one author, no sensitive content).

**Gaps (must fix before publishing)**
1. `packages/product-configurator/package.json` lacks `repository`, `homepage`, `bugs`, `author`, `publishConfig`, `engines`.
2. No CI (build/test/typecheck/e2e) and no release automation.
3. No `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `CHANGELOG.md`, issue/PR templates.
4. README has no badges, screenshot/GIF or live demo link; install instructions assume the npm package exists.
5. Playground is not deployed, so there is no live demo.
6. npm name `product-configurator` is free (404) but was unpublished in 2018, so reservation/similarity rules may block it. Verify with `npm publish --dry-run` or a first publish; fallback: scoped `@<user>/product-configurator`.
7. Source maps ship without `sourcesContent` (fine) but are 110 kB of the tarball; decide whether to keep them.
8. `.claude/launch.json` is tracked: dev-tool config that does not belong in a public repo.
9. `docs/IMPLEMENTATION_PLAN.md` is an internal task log ("each ends in a local commit"); reword or move to a roadmap/design-notes page.
10. Root `package.json` is `private` with name `product-configurator-monorepo`; fine, but root needs `license`, `repository`.
11. `typescript ^7.1.2`, `vite ^8`, `vitest ^5`: confirm these are stable releases (they install and run today).

**Nice to have**
- Dependabot/Renovate, npm provenance, `publint`/`arethetypeswrong` checks in CI, GitHub Pages/Vercel demo, `exports` `default` condition review, a `files` check test.

## Plan

### Phase 1: Repo hygiene (local, ~1 h)
- [ ] `git rm --cached .claude/launch.json`; add `.claude/` to `.gitignore`.
- [ ] Add repo metadata to `packages/product-configurator/package.json`:
  `repository` (with `directory`), `homepage`, `bugs`, `author`, `engines.node`, `publishConfig: { "access": "public", "provenance": true }`; add `license` and `repository` to the root.
- [ ] Reword `docs/IMPLEMENTATION_PLAN.md` (drop "local commit" language, keep as design history or fold into ROADMAP).
- [ ] Add `CONTRIBUTING.md` (setup, scripts, PR expectations), `CODE_OF_CONDUCT.md` (Contributor Covenant 2.1, with a contact address you are comfortable publishing), `SECURITY.md` (use GitHub private vulnerability reporting), `CHANGELOG.md` (Keep a Changelog, `0.1.0`).
- [ ] Decide contact address: the git author email (`mikolaj.brzostowski@gmail.com`) is already in history; use a GitHub noreply or project address in docs if you prefer.
- [ ] Optional: rewrite history with a noreply email before first push (`git filter-repo --mailmap`); only possible while nothing is public.

### Phase 2: Quality gates (~2 h)
- [ ] `.github/workflows/ci.yml`: Node 20 + 22, `npm ci`, typecheck, test, build, `publint`, `@arethetypeswrong/cli --pack`, and the e2e job (Playwright chromium install).
- [ ] Add a `check:pack` script asserting the tarball contents (no `src`, no tests, no vendor).
- [ ] Run `npm run e2e` once from a clean clone to prove it works without local state.
- [ ] `.github/dependabot.yml` (npm + github-actions, weekly).
- [ ] Issue templates (bug with repro link, feature) and PR template.

### Phase 3: Docs and demo (~2 h)
- [ ] Deploy playground (Vercel or GitHub Pages; needs `base` in `apps/playground/vite.config.ts` for Pages).
- [ ] Add README badges (npm, CI, license, bundle size), a screenshot/GIF and the demo link.
- [ ] Verify the README quick start by pasting it into `examples/consumer` (already covered by e2e; confirm snippet parity).
- [ ] Add GitHub repo description, topics (`react`, `three`, `react-three-fiber`, `product-configurator`, `3d`), social preview image.

### Phase 4: Publish (~30 min, needs you)
1. Create the GitHub repo (public) under `mikolajbrzostowski`; add remote; push `main`.
2. Enable: private vulnerability reporting, Discussions (optional), branch protection requiring CI.
3. npm: `npm login` (2FA on), then `npm publish --dry-run` in `packages/product-configurator` to confirm the name is acceptable.
4. First release: `npm publish --provenance --access public` from CI (preferred, using npm trusted publishing or an `NPM_TOKEN` secret) or locally with 2FA.
5. Tag `v0.1.0`, create a GitHub Release from the CHANGELOG.
6. Smoke test: `npm create vite` fresh React app, install from npm, paste the quick start.

### Phase 5: After launch
- Triage policy and response targets in CONTRIBUTING; label `good first issue` on roadmap items (GLTF models, i18n, URL state helpers).
- Publish a short announcement (r3f Discord/pmndrs, Reddit r/threejs, X) with the demo link.
- Adopt changesets or release-please for versioning; stay on `0.x` until the API settles, and document that.

## Decisions needed from you
1. GitHub owner/repo name (user `mikolajbrzostowski` or an org) and the final npm name (unscoped vs scoped).
2. Contact email for CODE_OF_CONDUCT/SECURITY, and whether to rewrite history to hide the author email.
3. Demo host: Vercel or GitHub Pages.
4. Release method: CI with provenance (recommended) or manual publish.
