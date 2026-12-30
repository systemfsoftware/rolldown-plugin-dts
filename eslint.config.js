import { sxzz } from '@sxzz/eslint-config'

export default sxzz({
  oxfmt: true,
  pnpm: true,
}).append({
  ignores: [
    // Fork-owned file, kept exactly as origin/main has it.
    '.github/dependabot.yml',
    'tests/rollup-plugin-dts/**',
    'dts.snapshot.json',
    // the fake JS snippets are pseudo code, not valid JavaScript
    'src/fake-js/README.md/**',
  ],
})
