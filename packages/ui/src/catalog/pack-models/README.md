# catalog/pack-models

A pack's data model (lmthing decisions 36 and 37): record types, references, sample rules, jobs, and where each
component of the pack is placed and what fills it. One `model.ts` per pack beside its components; data only.

- `model-schema.ts` the model's Zod schema, in the app graph's words (field kinds, `ref`, enum `final`, job ops).
- `sample-records.ts` deterministic sample records for a given today, with rules that follow a record's state
  (`cases`) or calendar weeks and months (`period`); `sampleValues` builds one record around an app's own values;
  `check-model.ts` checks them and the model.
- `bind-props.ts` a placement's component input built from the records alone; `source-info.ts` what a source gives;
  `per-period.ts` rows counted or summed per day, week or month (`per`). Lists of one field (`list`) or several
  fields of the same record (`fields`), sums, months,
  nested inputs (`object`), the person signed in (`me`, a role's `identity`) and host inputs (`hosts`).
- `need-tree.ts` a component's inputs all the way down (extends `catalog/needs`); `satisfy.ts` the proof per
  placement; `report-lines.ts` the printed report. The whole-pack test is `test/pack-models/`.
