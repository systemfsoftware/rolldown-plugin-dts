# @systemfsoftware/rolldown-plugin-dts@0.30.3

A memberless module re-exported with `export * as Ns` keeps a declaration for its namespace object, so a consumer of the bundle no longer fails with TS2304. Namespace re-exports of merged members are covered by a strict-consumer suite that compiles each fixture against both the sources and the bundle.
