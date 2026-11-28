---
title: Namespace re-exports keep every meaning of merged members - Plan
type: fix
date: 2026-11-28
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Namespace re-exports keep every meaning of merged members - Plan

## Goal Capsule

- **Objective:** a consumer of a declaration bundle compiles against `Ns.Member` exactly as against the unbundled declarations, for every member of a module re-exported with `export * as Ns`, and the fixed plugin is installable from npm as `@systemfsoftware/rolldown-plugin-dts`.
- **Execution profile:** one PR to this fork's `main`.
- **Stop conditions:** none reached. The declaration form the first draft prescribed (`export import Member = Local`) was refuted by measurement before implementation; the form that keeps every meaning is recorded in KTD1, and the tests in U1 hold it.

## Product Contract

### Problem Frame

Measured against the plugin at this fork's HEAD, with rolldown 1.3.3 and 1.3.4, the `tsc` and `oxc` generators, and TypeScript 5.9, 6.0.3 and 7.1-dev:

- A namespace re-export lowers to `declare namespace ns_d_exports { export { Local as Member } }` plus `export { ns_d_exports as Ns }`. The export-specifier alias names the whole symbol, so every merged member keeps its type, value and namespace meanings: interface+function (generics, defaults, overloads), type+const, class+namespace and enum+namespace all compile for a strict consumer of the bundle exactly as against the sources.
- The first draft's premise — that this form drops the interface half and a consumer gets TS2709 — did not reproduce for any shape. The prescribed replacement, `export import Member = Local`, is not valid TypeScript here: TS2702 when `Local` is a function or const merged with an interface, TS2303 when the alias names itself.
- One real defect lived in the same lowering: a module with no exports left `export { x_d_exports as Ns }` in the chunk while no statement declared `x_d_exports`, so every consumer of the bundle failed with TS2304.

Effect packages use namespace re-exports widely, so the shipped change is the memberless fix plus the strict-consumer suite that holds the merged-member behaviour in place.

### Requirements

- R0. If this unit fixed a defect or solved a problem whose cause no file in the diff already explains, the PR adds a `docs/solutions/` file that names that cause and where it lives by package and exported symbol (not a line number or code path, which rot); a file that only restates the PR title does not meet this.
- R1. A namespace produced from `export * as Ns` or `import * as Ns; export { Ns }` keeps every meaning (type, value, namespace) of each member, including merged interface+function, type+const, class+namespace and enum+namespace, with generics and overloads intact.
- R2. Members of two namespaced modules that share a name stay distinct, including when one module's member is merged and another's is single-meaning.
- R3. Output for bundles that use no namespace re-export is unchanged.
- R4. The package publishes as `@systemfsoftware/rolldown-plugin-dts` through the org's reusable release workflow with npm trusted publishing.

## Planning Contract

### Key Technical Decisions

- KTD1. **Keep the export-specifier alias as the member form.** Inside the namespace, `export { Local as Member }` names the merged symbol, so every meaning survives. `export import Member = Local` is rejected by TypeScript for a function or const local (TS2702) and is circular when the local has the member's own name (TS2303); renaming declarations to make the import-equals form fit would trade a correct alias for a scope-wide identifier rewrite. Splitting a member into `export type` / `export const` stays forbidden: it loses generics, overloads, construct signatures and nested merges.
- KTD2. **A memberless module still declares its namespace binding.** A module namespace object is a value even for a module that exports nothing, so a `__exportAll` call with no members and no flags argument lowers to `declare const x_d_exports: {}`. The flags argument marks a module whose members come from an external `export *`: `patchReExport` owns that binding and the lowering must leave it alone.
- KTD3. **Declared variables survive chunk rendering.** `renderChunk` emits only declarations backed by a runtime-binding array; a `VariableDeclaration` with `declare` set is already a declaration and is emitted instead of being dropped.

### Known limitation, recorded not fixed

A namespace re-export of a bundled barrel that both exports its own members and stars an external package (`ns.ts` = `export * from 'ext-pkg'` + `export interface Local`, `entry.ts` = `export * as Ns from './ns.js'`) loses the local members: `patchReExport` rewrites the chunk's `export { ns_d_exports as Ns }` to the external namespace import, so the declared namespace with `Local` stays unreferenced. Exposing both halves needs the external module's export names inside the namespace (`export import Name = external.Name`), because `export * from` is not permitted in a namespace body (TS1194). That enumeration is a separate piece of work; the fixture is not kept because its expected output cannot be produced today.

## Implementation Units

### U1. Namespace lowering keeps every merged member and declares every binding

- **Goal:** R1–R3.
- **Files:** `src/fake-js/patch.ts` (`patchTsNamespace`, `getExportAllNamespace`), `src/fake-js/index.ts` (`renderChunk`), `tests/namespace-merged-members.test.ts`, `tests/fixtures/namespace-merged-members/**` (cases, plus the `external-package/ext-pkg` fixture package), `tests/__snapshots__/namespace-merged-members.test.ts.snap`, and the R0 file under `docs/solutions/`.
- **Test scenarios**, each with a consumer compiled twice — against the sources and against the bundle — by the same strict consumer (`strict`, `declaration`, `skipLibCheck: false`, `module: nodenext`):
  - Interface+function with generics, defaults and overloads: `Ns.Workflow<A>` as a type and every overload in value position.
  - Type+const whose const type does not mention the type: `const x: Ns.Id = Ns.Id("a")` compiles.
  - Class+namespace and enum+namespace: instance type, constructor, enum member, static member and nested namespace members resolve.
  - Two namespaced modules each merging `Config`: `A.Config` and `B.Config` stay distinct.
  - Asymmetric collision in one chunk: a merged `Workflow` beside a value-only `Workflow` and a type-only `Workflow`, each reached through its own namespace; every position the source allows resolves against the right local.
  - `export *` inside a namespaced barrel, and `import * as X; export { X }`.
  - `export * as Ext from 'ext-pkg'` and `import * as Ext from 'ext-pkg'; export { Ext }`, with `ext-pkg` external and exporting a merged interface + function.
  - `export * as Ns from './barrel.js'` where the barrel only stars `ext-pkg`: the flags branch of `patchTsNamespace` leaves the binding to `patchReExport`, and the external merged member resolves through the namespace.
  - A memberless module: the bundle declares its namespace binding instead of exporting an undeclared name.
  - A bundle with no namespace re-export: its snapshot is unchanged.
- **Verification:** the strict consumer compiles both layouts of every fixture with no diagnostics; the bundle snapshots are committed.

### U2. Publish under the org scope

- **Goal:** R4.
- **Files:** `package.json` (name, repository, homepage, bugs), `release.jsonc`, `.changeset/**`, `.github/workflows/release.yml`, `.github/workflows/changeset-check.yml`, `.github/workflows/unit-test.yml`, `flake.nix`, `flake.lock`, `pnpm-workspace.yaml`, `README.md` install line (conductor-owned).
- **Approach:** follow systemfsoftware/api-extractor-effect's `.github/workflows/release.yml` and `release.jsonc`; the repository root is the workspace's only member so the publish job's `.#workspace-tarballs` packs it.
- **Test expectation:** none -- release configuration.
- **Verification:** `nix build .#workspace-tarballs` produces the scoped tarball and the publish job's `index.json`; the first publish of the new name needs the trusted-publisher bootstrap named in the PR.

## Verification Contract

| Gate             | Command                                                                                                         |
| ---------------- | --------------------------------------------------------------------------------------------------------------- |
| Tests            | `pnpm vitest run tests/namespace-merged-members.test.ts` locally, plus the suites for files touched; full on CI |
| Typecheck        | `pnpm --filter @systemfsoftware/rolldown-plugin-dts typecheck`                                                  |
| Lint             | `pnpm exec eslint` on the changed files                                                                         |
| Release artifact | `nix build .#workspace-tarballs`                                                                                |

## Definition of Done

- R0–R4 hold; the PR is open and pushed; abandoned-attempt code removed; the known limitation above is recorded for its own unit rather than silently left.
