# catalog/trial

Trial parts as data (trial parts plan, decisions 2 and 3). A trial part is written on a ui branch
`trial/<part>`, built by `scripts/trial/build-part.ts` to `{part, hash, meta, props, examples, prompt, module}`,
stored and served by the harness, and named in one app's graph. Nothing here runs part code.

- `built-part.ts` the shapes: what the build writes (`builtPartSchema`) and what a graph carries (`trialPartSchema`).
  Meta is looks only: no actions, local state or variants.
- `part-hash.ts` the content address: SHA-256 over canonical JSON of everything but the hash.
- `sha256.ts` a synchronous SHA-256, so the build, the harness and the phone compute the same hash.
- `trial-definition.ts` a catalog `Definition` from a part's meta and props JSON Schema.
- `kit-scope.ts` the kit names a host gives a part (`trialKitName`); the phone, the gallery and the allowed list use it.
