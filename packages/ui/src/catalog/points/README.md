# catalog/points

Extension points (trial parts T6, spec "Trial parts grow"): data only, built without React.

- `point.ts` the shapes: a point's `scope` (whose part scope the extension draws in, so its presses are that
  component's own), `props` (Zod), closed `events` (each an action the host already declares on a part, offered
  when a prop is set) and `samples` the contract tests draw it with; a `PointTable` is one file's points.
- `List.ts` `List`'s own point: `row`. `collection.ts` the points every collection line has, drawn by host lines:
  `pager` (page `Button` lines), `empty` (the `Empty` line), `heading` (the `SectionTitle` line).
- `table.ts` is generated (`pnpm build:entries`) from every `export const <name>Points`: a new file adds points.
- `fills.ts` the table by component, `fillsSchema` (an extension's `meta.fills`) and `fillsProblem` (its props
  must be its point's props exactly).

A view asks the kit's point registry (`usePoint`); with no extension it draws exactly as before.
