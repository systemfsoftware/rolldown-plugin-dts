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
- **Stop conditions:** stop and report if no single-file declaration form keeps type, value and namespace meanings of a merged member inside a namespace.

## Product Contract

### Problem Frame

Bundling declarations that contain `export * as Workflow from './ns.js'`, where `ns.ts` merges `interface Workflow` with `declare function Workflow`, produces a value namespace without the interface. A consumer writing `Workflow.Workflow` as a type gets TS2709. Effect packages use this shape widely.

### Requirements

- R0. If this unit fixed a defect or solved a problem whose cause no file in the diff already explains, the PR adds a `docs/solutions/` file that names that cause and where it lives by package and exported symbol (not a line number or code path, which rot); a file that only restates the PR title does not meet this.
- R1. A namespace produced from `export * as Ns` or `import * as Ns; export { Ns }` keeps every meaning (type, value, namespace) of each member, including merged interface+function, type+const, class+namespace and enum+namespace, with generics and overloads intact.
- R2. Members of two namespaced modules that share a name stay distinct.
- R3. Output for bundles that use no namespace re-export is unchanged.
- R4. The package publishes as `@systemfsoftware/rolldown-plugin-dts` through the org's reusable release workflow with npm trusted publishing.

## Planning Contract

### Key Technical Decisions

- KTD1. **Lower a namespace member as an import-equals alias of its renamed local.** Inside the namespace, `export import Member = Local` aliases the whole merged symbol, so every meaning survives. The local is the bundle's renamed binding, never the member's own name.
- KTD2. **Keep both halves of a merged member in the bundle.** The namespace's members are retained even when no exported signature references the type half.

## Implementation Units

### U1. Namespace lowering keeps merged members

- **Goal:** R1–R3.
- **Files:** `src/fake-js/*.ts`, `tests/` (new fixtures and a strict-consumer typecheck), `tests/__snapshots__/`.
- **Test scenarios:**
  - Interface+function with generics, defaults and overloads: `Ns.Workflow<A, B, C>` as a type and `Ns.Workflow(1)` as a value both compile.
  - Type+const whose const type does not mention the type: `const x: Ns.Id = Ns.Id("a")` compiles.
  - Class+namespace and enum+namespace: instance type, constructor, enum member and nested namespace members resolve.
  - Two namespaced modules each merging `Config`: `A.Config` and `B.Config` stay distinct.
  - `export *` inside a namespaced barrel, and `import * as X; export { X }`.
  - Every existing snapshot for bundles without namespace re-exports is unchanged.
- **Verification:** the strict consumer (strict, declaration, skipLibCheck false) compiles every fixture with no diagnostics.

### U2. Publish under the org scope

- **Goal:** R4.
- **Files:** `package.json` (name, repository), `.github/workflows/release.yml` and the release config the org workflow reads, `README.md` install line.
- **Approach:** follow systemfsoftware/api-extractor-effect's `.github/workflows/release.yml` and `release.jsonc`.
- **Test expectation:** none -- release configuration.
- **Verification:** the release workflow's dry steps pass on CI; anything the first publish of the new name needs is named in the PR.

## Verification Contract

| Gate | Command |
| --- | --- |
| Tests | `pnpm test` for the changed areas locally; full on CI |
| Typecheck | `pnpm typecheck` |
| Lint | `pnpm lint` |

## Definition of Done

- R0–R4 hold; the PR is open and pushed; abandoned-attempt code removed.
