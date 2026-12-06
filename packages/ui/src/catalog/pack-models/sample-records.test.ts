import { expect, it } from "vitest";
import { checkRecords } from "./check-model";
import type { PackModel } from "./model-schema";
import { dayGap, sampleRecords } from "./sample-records";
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

/** The tiny model with one record's facts following its name, a sale price above the price, and seats per lesson. */
function followingModel(): PackModel {
  const lesson = tinyModel.types.lesson!;
  const seat = tinyModel.types.seat!;
  return {
    ...tinyModel,
    types: {
      lesson: {
        ...lesson,
        fields: {
          ...lesson.fields,
          date: {
            kind: "date",
            label: "Date",
            required: true,
            sample: { days: [1, 8], values: [8, 1], with: "name" },
          },
          time: {
            kind: "time",
            label: "Time",
            required: true,
            sample: { from: "08:00", to: "10:00", step: 30, at: ["09:30", "08:00"], with: "name" },
          },
          price: {
            kind: "money",
            label: "Price",
            required: true,
            min: 0,
            max: 9000,
            sample: { min: 1000, max: 2000, values: [1200, 1800], with: "name" },
          },
          was: {
            kind: "money",
            label: "Was",
            required: false,
            min: 0,
            max: 9000,
            sample: { min: 1000, max: 2400, values: [null, 2400], with: "name", above: "price" },
          },
          ends: {
            kind: "date",
            label: "Ends",
            required: true,
            sample: { days: [365, 730], after: "date", dayStep: 365 },
          },
        },
      },
      seat: {
        ...seat,
        fields: {
          ...seat.fields,
          lesson: {
            kind: "ref",
            label: "Lesson",
            required: true,
            entity: "lesson",
            sample: { counts: [0, 2] },
          },
        },
      },
    },
  };
}

it("follows a field with listed values, keeps a price above another, and gives a parent its counted records", () => {
  const model = followingModel();
  const fixture = sampleRecords(model, "2026-11-21");
  expect(checkRecords(model, fixture)).toEqual([]);
  expect(
    fixture.records.lesson!.map(({ values }) => [
      values.name,
      values.date,
      values.time,
      values.price,
      values.was,
    ]),
  ).toEqual([
    ["Flow", "2026-11-29", "09:30", 1200, null],
    ["Core", "2026-11-22", "08:00", 1800, 2400],
  ]);
  for (const { values } of fixture.records.lesson!)
    expect([365, 730]).toContain(dayGap(String(values.date), String(values.ends)));
  expect(fixture.records.seat!.slice(0, 2).map(({ values }) => values.lesson)).toEqual([
    "lesson_2",
    "lesson_2",
  ]);
});

it("reports a was-price that is not above the price, and a parent short of its counted records", () => {
  const model = followingModel();
  const fixture = sampleRecords(model, "2026-11-21");
  fixture.records.lesson![1]!.values.was = 1500;
  fixture.records.seat![1]!.values.lesson = "lesson_1";
  expect(checkRecords(model, fixture)).toEqual([
    expect.stringContaining("lesson_2.was: not above price"),
    expect.stringContaining("seat.lesson: 1 records point at lesson_2"),
  ]);
});
