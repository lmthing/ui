# catalog/pack-models

A pack's data model (lmthing decisions 36 and 37): record types, references, sample rules, jobs, and where each
component of the pack is placed and what fills it. One `model.ts` per pack beside its components; data only.

- `model-schema.ts` the model's Zod schema, in the app graph's words (field kinds, `ref`, enum `final`, job ops).
- `sample-records.ts` deterministic sample records for a given today; `check-model.ts` checks them and the model.
- `bind-props.ts` a placement's component input built from the records alone; `source-info.ts` what a source gives.
- `need-tree.ts` a component's inputs all the way down (extends `catalog/needs`); `satisfy.ts` the proof per
  placement; `report-lines.ts` the printed report. The whole-pack test is `test/pack-models/`.
