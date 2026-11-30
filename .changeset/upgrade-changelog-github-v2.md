---
'fabrique': patch
_:
  pr: 24
---

Upgraded the release toolchain to `@changesets/changelog-github@2` and `@changesets/cli@3.1`: changeset pull-request references now live in the frontmatter metadata (the `_` key) instead of the summary, and projects generated from the `lib` template ship the new toolchain.
