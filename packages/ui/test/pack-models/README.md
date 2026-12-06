# test/pack-models

Pack data models (lmthing decisions 36 and 37): every pack with `model.ts` is proved satisfiable from it, with no
model call.

- `models.test.tsx`: per pack, the static check of every placement and job, the sample records against their
  rules, each placement's input built from the samples alone (it must parse), and a render in calm light and dark
  that draws none of the controls the placement says are hidden.
- `pressable-parts.ts`: the parts a person can press in rendered markup.
- `reports/<pack>.txt`: the printed report, per component how each input and action is satisfied (file snapshots;
  update with `vitest -u` and read the diff).
