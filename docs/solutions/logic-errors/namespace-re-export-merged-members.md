---
title: A namespace re-export keeps the whole merged symbol and always declares its binding
date: 2026-11-28
category: logic-errors
module: rolldown-plugin-dts
problem_type: logic_error
component: declaration bundling
symptoms:
  - 'A consumer fails with TS2304, `Cannot find name ''x_d_exports''`, for `export * as Ns from "./module.js"` whose module exports nothing'
  - 'A member reached through `Ns.Member` in a type position fails with TS2709 when its type half is absent from the bundle, and in a value position when its value half is absent'
  - 'A type-and-const or interface-and-function member keeps only one of its meanings after bundling'
root_cause: tool_behavior
resolution_type: code_fix
severity: high
applies_when:
  - Bundling declarations produced from `export * as Ns from "./module.js"` or from `import * as Ns from "./module.js"; export { Ns }`
  - Lowering the bundler's `__exportAll` object back into a `declare namespace`
  - Choosing how a namespace member is written inside the emitted namespace
retire_when: 'The strict-consumer suite passes for every merged shape and for a memberless module'
tags: [export-star-as, declaration-merging, ts2304, ts2702, ts2709, namespace]
---

# A namespace re-export keeps the whole merged symbol and always declares its binding

## Problem

A namespace re-export crosses two representations. Rolldown builds a runtime object with `__exportAll`
and the declaration chunk turns that object into a `declare namespace`. `patchTsNamespace` is the single
place where the second representation is produced, so it is the single place where a meaning can be
dropped. Two defects lived there, and only one of them is about merging.

A member of the namespace is an alias of the target module's symbol, and a TypeScript symbol is a set of
meanings: $\text{symbol}(M) = \{\text{type}(M), \text{value}(M), \text{namespace}(M)\}$. The bundle must
reproduce the same set:

$$\text{meanings}_{\text{bundle}}(Ns.M) = \text{meanings}_{\text{source}}(M) \quad \forall M \in Ns$$

The first defect violated this for a _memberless_ module: the module namespace object is a value even when
the module exports nothing ($\text{symbol}(Ns) = \{\text{value}\}$, a readonly empty record), but an empty
`declare namespace` carries no value at all. Suppressing the declaration when `__exportAll` had no
properties left `export { x_d_exports as Ns }` naming an identifier that no statement declared — TS2304 for
every consumer, while the module's own type-only re-exports stayed correct because they never needed the
binding to be a value.

The second defect is the one the fix was expected to repair but did not survive measurement: the member
alias inside the namespace. Three forms were measured against a strict consumer (strict, declaration,
`skipLibCheck: false`):

| Inside `declare namespace Ns`   | Merged interface + function | Class + namespace | Enum + namespace | Type + const |
| ------------------------------- | --------------------------- | ----------------- | ---------------- | ------------ |
| `export { Local as Member }`    | keeps both                  | keeps both        | keeps both       | keeps both   |
| `export import Member = Local`  | TS2702                      | keeps both        | keeps both       | TS2702       |
| `export import Member = Member` | TS2303                      | TS2303            | TS2303           | TS2303       |

`export import` aliases an _entity name_, so it only accepts locals that are themselves namespaces (a class,
an enum, a namespace, or a qualified name into one). A function or const merged with an interface is not one:
TS2702, `only refers to a type, but is being used as a namespace here`. Naming the member itself is TS2303,
`Circular definition of import alias`. The export-specifier alias accepts every symbol and is therefore the
only single-declaration form that keeps every meaning; rewriting it to `export import` would have to rename
the declaration first, which trades a correct alias for a scope-wide identifier rewrite.

## Failure mechanism

1. Rolldown emits the namespace object as `var x_d_exports = __exportAll({ ...members }, flags?)`.
2. `getExportAllNamespace` classifies the call. A flags argument marks a module with an external `export *`:
   its members are copied from the external module, `patchReExport` rewrites the consumers, and the object
   must not become a namespace. Without flags the object is the module's own namespace.
3. `patchTsNamespace` replaces the call with a declaration. If it replaces it with nothing, step 4 is broken.
4. The chunk exports the binding: `export { x_d_exports as Ns }`. Every identifier in an export specifier
   needs a declaration in the same chunk, and the declaration must carry the same _kind_ of meanings as the
   runtime object it stands for.

## Architectural invariants

- **A namespace member is an alias of the whole symbol.** Never re-emit a member's declarations inside the
  namespace, never split a merged member into a `type` and a `const` alias, and never rewrite a declaration
  name to make an alias form fit. The export-specifier alias is the form; the tests are what keep it.
- **A declaration that a chunk exports is declared in that chunk, with matching meanings.** A module namespace
  object is a value, so a memberless `__exportAll` lowers to `declare const x_d_exports: {}`; a namespace with
  members lowers to `declare namespace x_d_exports { ... }`. The chunk renderer keeps declared variables
  (`declare` on a `VariableDeclaration`) instead of dropping them as runtime plumbing.
- **External-star plumbing is not a namespace.** The flags argument of `__exportAll` means the members come
  from an external module; `patchReExport` owns that path, and `patchTsNamespace` must leave the binding to it.
- **The lowering decision is per call, not per name.** Two namespaces in one chunk may have the same member
  names, and one module's plumbing may share a name with another module's export.

## Verification

The strict-consumer suite in `namespace-merged-members.test.ts` compiles every fixture's consumer twice, once
against the sources and once against the bundle, and requires both to be diagnostic-free; the bundle is also
snapshotted. The fixtures cover interface + function with generics, defaults and overloads, type + const where
the const's type never mentions the type, class + namespace, enum + namespace, two namespaced modules that both
merge `Config`, `export *` inside a namespaced barrel, `import * as X; export { X }`, a bundle with no namespace
re-export (the snapshot is the record that its output did not change), and the memberless module that exposed
the TS2304 defect.

The parity rule is the acceptance test: for every fixture, the consumer's diagnostics against the bundle equal
its diagnostics against the sources. A change to the lowering that drops a meaning shows up as a diagnostic
difference, not as a reviewer's reading of the emitted text.
