import { expect, it } from "vitest";
import { bindProps, packModels, sampleRecords, type ComponentUse } from "@lmthing/ui/catalog";
import { modelToday } from "./model-today";

it("balances goals for and against in the league table and on each matchday", () => {
  const model = packModels.sports;
  const uses: readonly ComponentUse[] = model.uses;
  const fixture = sampleRecords(model, modelToday);
  const { rows } = bindProps(
    model,
    fixture,
    uses.find(({ component }) => component === "Standings")!,
  ) as { rows: { for: number; against: number; won: number; lost: number }[] };
  expect(rows.reduce((sum, row) => sum + row.for, 0)).toBe(rows.reduce((sum, row) => sum + row.against, 0));
  expect(rows.reduce((sum, row) => sum + row.won, 0)).toBe(rows.reduce((sum, row) => sum + row.lost, 0));
  const results = fixture.records.result!;
  const dates = new Set(results.map(({ values }) => values.date));
  expect(dates.size).toBe(5);
  for (const date of dates) {
    const matches = results.filter(({ values }) => values.date === date).map(({ values }) => values);
    expect(new Set(matches.map(({ side }) => side)).size).toBe(rows.length);
    expect(matches.map(({ scored, conceded }) => `${scored}-${conceded}`).sort()).toEqual(
      matches.map(({ scored, conceded }) => `${conceded}-${scored}`).sort(),
    );
    for (const { scored, conceded, outcome } of matches)
      expect(outcome).toBe(Number(scored) > Number(conceded) ? "w" : scored === conceded ? "d" : "l");
  }
});
