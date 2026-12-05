# purity

The looks-only check for trial parts (app plan `agents/plans/trial-parts.md`, decision 4).
`checkPart({ file, source, prompt })` returns findings (file, line, rule, reason); an empty list is a pass.
CLI: `pnpm purity <Part.tsx>...` reads each part and its sibling `.prompt.md`; exit 1 on any finding.
`allowed.ts` is the allowed list: modules and names, globals, `new` targets, kit attributes. Anything not
listed fails. Work is on the AST through the TypeScript compiler, binding the file alone (no lib, no resolve).
Rules: imports, globals and how each allowed name may be used (`call`, `tag`, `value`, listed members);
no realm names (`constructor`, `__proto__`, `_x`) read, destructured or used as object keys; computed keys
only numbers, allowed literals or `{ __proto__: null }` const tables; no state, effects, timers, classes,
async, `this`, `eval`, dynamic import or top-level statements; changes only to values made in the same
function; kit tags only with listed attributes, no functions, refs, raw elements or unknown spreads;
photo and link values fixed or passed along; `meta` names the part and asks for no live machinery.
`fixtures/` holds hostile parts (each names the rules it must fail) and clean parts (must pass).
`survey.ts` runs the check over every catalog component: `pnpm exec tsx scripts/purity/survey.ts`.
