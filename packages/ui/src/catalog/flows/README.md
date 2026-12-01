# flows

Data-only flow blueprints, schema (`blueprint.ts`), shared screen helpers (`screens.ts`) and registry door (`index.ts`).

Rules:

- Pair every `<id>.ts` blueprint with `<id>.prompt.md` (`Purpose`, `Pick`, `Avoid`, `Writer` bullets).
- Annotate every blueprint export explicitly as `export const <name>: FlowBlueprint<"<id>"> = { ... };`.
- Never use `satisfies FlowBlueprint` on blueprint exports: inferred literal types bloat `.d.ts` emit and trigger `TS7056`.
- Register each blueprint in `index.ts` under `FlowBlueprintId` and `builtInFlowBlueprints`.
- Generated `src/entry/catalog.ts` types `flowBlueprints` as `FlowBlueprintRegistry<FlowBlueprintId>`.
