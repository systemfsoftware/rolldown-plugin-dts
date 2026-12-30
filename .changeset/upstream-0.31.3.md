---
"@systemfsoftware/rolldown-plugin-dts": minor
---

Sync with upstream 0.31.3.

What you get:

- Module augmentations of bundled files, such as `declare module './foo.js'`, are rewritten to the output chunk that contains the augmented module or to an entry that re-exports it. If no chunk exports every augmented name under the same name, the augmentation is kept and a warning is reported.
- Without a `logger`, build warnings are reported as Rolldown logs instead of writing to `console`.
- The TypeScript 7 generator is named TypeScript 7 (was TypeScript Go), and its log line names the compiler package and version actually loaded.
- Content mappers can take their file extensions from the mapper package's `package.json`, and mappers are resolved from a symlinked tsconfig where it is linked.
- Fixes: preserve the package type when loading source files, hoist `/// <reference lib>` directives, clean up the tsgo temp directory when the process fails, deconflict top-level and nested namespace members, and allow `@volar/typescript` 2.5 next to `vue-tsc`.

What now breaks:

- The `rolldown` peer range is `^1.5.0` (was `^1.2.0`).
- TypeScript 7.1 pre-releases are no longer supported: the `typescript` peer range is `^5.0.0 || ^6.0.0 || ~7.0.0 || ~7.1.0`, and the `tsrs` peer range is `~7.1.0`.
- The `dts-resolver` dependency is removed; declaration resolution uses `resolveDtsSync` from Rolldown.
- Augmenting a package that is bundled from `node_modules` is now an error; mark the package as external.
