# catalog/points

Extension points (trial parts T6, T6b; spec "Trial parts grow"): data only, built without React.

- `point.ts` the shapes: a point's `scope` (whose part scope the extension draws in, so its presses are that
  component's own), `props` (Zod), closed `events` (each an action the host already declares on a part, offered
  when a prop is set, or always), `applies` (the host styles that draw the piece), `samples` and `host` (the host
  props that draw a sample in place) for the contract tests. A `PointTable` is one file's points.
- One file per component, named after it (`List.ts`, `KeyValue.ts`, ...), exporting `<component>Points`.
  `collection.ts` holds the points every collection line has, drawn by host lines: `pager`, `empty`, `heading`.
- `host.ts` helpers: `pointItem` (an item id), `pointFields` (the set fields), `itemsHost` (a sample at its item).
- `table.ts` is generated (`pnpm build:entries`): it re-exports and lists every `<name>Points`.
- `fills.ts` the table by component, `pointApplies`, `fillsSchema` (an extension's `meta.fills`) and
  `fillsProblem` (its props must be its point's props exactly).

A view asks the kit's point registry (`usePoint`); with no extension it draws exactly as before.
