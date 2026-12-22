---
'fabrique': minor
_:
  pr: 27
---

Shipped a `.env.example` file (also in the `lib` template) documenting the `GITHUB_TOKEN` personal access token used to resolve the changelog links when building or releasing with pending changesets, and made the `build` and `release` commands load the project `.env` file automatically (resolved from the working directory instead of the `fabrique` package directory).

The manual release now falls back to a pull request when the version bump commit cannot be pushed directly to the release branch: the commit is pushed to a `chore/version-bump-v*` branch and the pull request is set to auto-merge. This covers the very first release of a package, which must be published manually before its npm OIDC trusted publishing can be enabled, while the release branches only accept the version bump pushed by the release workflow.
