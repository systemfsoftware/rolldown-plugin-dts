# Change intents

One file per change, read by pnpm-release-management's release tools. A change
to the plugin needs one; `none` records a change that ships no new version.

An intent's frontmatter names the package and its bump, and its body is the
release note:

```markdown
---
"@systemfsoftware/rolldown-plugin-dts": patch
---

The released behaviour, in one sentence.
```

The gate in `release.jsonc` is `paths`, so any change under the workspace's
only member — the repository root — needs an intent. The release pull request
consumes pending intents and writes the changelog; a released version is a
`@systemfsoftware/rolldown-plugin-dts@vX.Y.Z` tag, a GitHub Release, and an npm
publish through trusted publishing.
