# trial

Trial parts (trial parts plan): one part per ui branch `trial/<part-id>` as `src/trial/<Id>.tsx` (meta, props,
examples, a view named `<Id>`) and `<Id>.prompt.md`. The module is CommonJS that may `require` only
`react/jsx-runtime` and `@lmthing/ui/kit`; the host loads it only after the hash matches.

- `build-part.ts` (`pnpm trial:build <file> --part <id> --out <dir>`): purity, prompt, data, view module; writes
  the catalog's `builtPartSchema` with `hash = partHash(...)`. `part-source.ts` splits data and view.
- `purity-hook.ts` the one call to the purity check (`scripts/purity`, T2) on the exact source it builds.
- `check-part.ts` the fast lane's checks (T3, `pnpm trial:check`): purity, types, build, one render
  (`shoot-part.ts`, `?trial=1`, calm light and dark); `check.json` with findings and times.
- `shoot-props.ts` (`pnpm trial:shoot <built.json> --props <json> --out <png>`) draws a part with a placed line's props.
- `look-part.ts` the slow lane's theme check (T4, `pnpm trial:look <built.json> --out <dir>`): every preset, both
  modes and densities, with the look tool's checks (`look.json`).
- `promote-part.ts` (T4, `pnpm trial:promote <file> --part <id> --id <CatalogId> --pack <pack|core> --texts <json>
  --shape <json>`) makes a part a catalog component with probes, a contract test and its pack's wiring; the pure
  edits are `promote-source.ts` and `promote-list.ts` (rows become items, written props defaults: slot-eligible).
- `pick-probe.ts` (T8, `pnpm trial:pick --id <Id> --pack <pack> --out <json>`) replays the pack's recorded probes:
  the person's words choose the promoted component, the near miss does not (the pick probe before a merge).
- `writer-guide.ts` writes `src/trial/writer-guide.md` (`pnpm trial:guide`; `--check` fails when out of date).
