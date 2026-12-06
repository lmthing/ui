# trial

Builds one trial part (trial parts plan, decisions 2 to 4). A part is written on a ui branch `trial/<part-id>`
as `src/trial/<Id>.tsx` (meta, props, examples and a view named `<Id>`) with `<Id>.prompt.md` beside it.

`pnpm trial:build src/trial/<Id>.tsx --part <part-id> --out <dir>` writes `<dir>/<part-id>.json`: the catalog's
`builtPartSchema` (`src/catalog/trial`) with `hash = partHash(...)`.

- `build-part.ts` the build: purity check, prompt, data (meta, props as JSON Schema, examples), view module.
- `part-source.ts` splits the source: the data the build reads in Node, and the view alone for the browser.
- `purity-hook.ts` the one call to the purity check (`scripts/purity`, T2) on the exact source and prompt it builds.
- `check-part.ts` the fast lane's checks (T3): `pnpm trial:check src/trial/<Id>.tsx --part <id> --out <dir>` runs the
  purity check and a strict type check, then the build and one render (`shoot-part.ts`: the gallery's `?trial=1`
  page, calm light and dark, screenshot), and writes `<dir>/check.json` with findings and times per stage.
- `look-part.ts` the slow lane's theme check (T4): `pnpm trial:look <built.json> --out <dir>` draws the part in
  `?trial=1` across every preset, both modes and both densities and runs the look tool's checks (`look.json`).
- `promote-part.ts` (`pnpm trial:promote <src/trial/Id.tsx> --part <id> --id <CatalogId> --pack <pack|core>
  --texts <json>`) moves a part into the catalog with probes, a contract test and its pack's wiring;
  `promote-source.ts` holds the pure edits (tested).
- `writer-guide.ts` writes `src/trial/writer-guide.md` for the coding model from `scripts/purity/allowed.ts`, the
  kit's types and `sample/` (`pnpm trial:guide`; `--check` fails when it is out of date).

The module is CommonJS. It may `require` only `react/jsx-runtime` and `@lmthing/ui/kit` (names one by one);
the host gives it those and nothing else, and loads it only after the hash matches.
