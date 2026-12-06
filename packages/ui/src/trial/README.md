# trial

Trial parts: one part per ui branch `trial/<part-id>`, never on main (trial parts plan, decision 2). The
exceptions are the extensions built by hand as proofs of a point (T6): `ArrowsPager` and `OpenRow`, which the
contract tests in `test/points` run on with any extension a branch adds here.
A part is `<Id>.tsx` (exports `meta` without purpose and pick, `props`, `examples`, and a view named `<Id>`)
and `<Id>.prompt.md` (Purpose, Pick, optional Writer bullets, as for components).

Looks only: values in, kit pieces and theme tokens out. The view imports only from `../kit`;
the data only from `zod` and `../catalog`. No state but `useKitState` (contained, T6), no effects, timers,
network, storage or globals.
Build: `pnpm trial:build src/trial/<Id>.tsx --part <part-id> --out <dir>` (`scripts/trial`).
On promotion the part moves to a domain pack and gains probes and recordings like any component.
`writer-guide.md` is generated (`pnpm trial:guide`): what the coding model reads before writing a part.
