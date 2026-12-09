---
'fabrique': patch
_:
  pr: 26
---

Upgraded the dependencies (`@inquirer/prompts@9`, `prettier@3.10.2`, `@changesets/changelog-github@2.0.1`) and the `actions/setup-node` GitHub Action to `v7.2.0`: projects generated from the `lib` template ship the updated toolchain, and no longer include a dependabot configuration since fabrique itself upgrades their dependencies.
