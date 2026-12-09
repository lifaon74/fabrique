# fabrique

## 2.1.5 (2026-12-09)

### Patch Changes

- Upgraded the dependencies (`@inquirer/prompts@9`, `prettier@3.10.2`, `@changesets/changelog-github@2.0.1`) and the `actions/setup-node` GitHub Action to `v7.2.0`: projects generated from the `lib` template ship the updated toolchain, and no longer include a dependabot configuration since fabrique itself upgrades their dependencies. ([#26](https://github.com/lifaon74/fabrique/pull/26))

## 2.1.4 (2026-11-30)

### Patch Changes

- Upgraded the release toolchain to `@changesets/changelog-github@2` and `@changesets/cli@3.1`: changeset pull-request references now live in the frontmatter metadata (the `_` key) instead of the summary, and projects generated from the `lib` template ship the new toolchain. ([#24](https://github.com/lifaon74/fabrique/pull/24))

## 2.1.3 (2026-11-27)

### Patch Changes

- Upgraded Yarn to 4.19.0 and refreshed the dependency ranges (`vite`, `vitest`, `@inquirer/prompts`, `@types/node`, `@vitest/coverage-istanbul`); projects generated from the `lib` template now ship with Yarn 4.19.0 and the updated dev dependencies. ([#23](https://github.com/lifaon74/fabrique/pull/23))

## 2.1.2 (2026-11-23)

### Patch Changes

- Projects generated from the `lib` template now ignore the `.superpowers/` directory in both `.gitignore` and `.prettierignore`, keeping generated repositories clean of superpowers artifacts. ([#22](https://github.com/lifaon74/fabrique/pull/22))

## 2.1.1 (2026-11-23)

### Patch Changes

- Polished the release automation: the version bump commits are now authored as `github-actions[bot]` (with the bot badge on GitHub), and the generated `CHANGELOG.md` is exempt from the format check so it cannot break `fb:format:check` after a release. ([#21](https://github.com/lifaon74/fabrique/pull/21))

## 2.1.0 (2026-11-23)

### Minor Changes

- Automated the release flow with [Changesets](https://github.com/changesets/changesets): version bumps and the `CHANGELOG.md` are generated from changeset files — no more manual `package.json` version edits. ([#20](https://github.com/lifaon74/fabrique/pull/20))
  
  - `setup-github-repository` configures a release deploy key that lets the release workflow push the version bump commit to the protected branches.
  - CI releases (pushes to `main` and `develop`) skip the publication when the equivalent version
    is already on npm (docs-only merges stay green), and builds no longer fail without pending changesets.
  - Every build ships the committed or freshly generated `CHANGELOG.md`.
  - Projects created from the `lib` template come with the changesets setup (config, `generate-changeset` agent skill and documentation).
