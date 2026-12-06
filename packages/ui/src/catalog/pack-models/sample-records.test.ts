import { expect, it } from "vitest";
import { checkRecords } from "./check-model";
import { sampleRecords } from "./sample-records";
import { tinyModel } from "./tiny-model.test-data";

it("builds the same records for the same today, obeying every rule", () => {
  const fixture = sampleRecords(tinyModel, "2026-11-21");
  expect(sampleRecords(tinyModel, "2026-11-21")).toEqual(fixture);
  expect(checkRecords(tinyModel, fixture)).toEqual([]);
  expect(fixture.records.lesson!.map(({ values }) => values.name)).toEqual(["Flow", "Core"]);
  for (const { values } of fixture.records.lesson!) expect(String(values.date) > "2026-11-21").toBe(true);
  expect(
    fixture.records.seat!.every(({ values }) => ["lesson_1", "lesson_2"].includes(String(values.lesson))),
  ).toBe(true);
});

it("reports a record that breaks its rule", () => {
  const fixture = sampleRecords(tinyModel, "2026-11-21");
  fixture.records.lesson![0]!.values.date = "2026-11-01";
  expect(checkRecords(tinyModel, fixture)).toEqual([expect.stringContaining("lesson_1.date")]);
});
