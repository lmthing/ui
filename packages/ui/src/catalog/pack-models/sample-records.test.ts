import { expect, it } from "vitest";
import { checkModel, checkRecords } from "./check-model";
import type { PackModel } from "./model-schema";
import { dayGap, sampleRecords, sampleValues } from "./sample-records";
import { clubModel, tinyModel } from "./tiny-model.test-data";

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

/** The tiny model with rules that follow a record's state: a past lesson for a seat that was used, no note on an
 * empty seat, and a later date for a seat that is out. */
function stateModel(): PackModel {
  const lesson = tinyModel.types.lesson!;
  const seat = tinyModel.types.seat!;
  return {
    ...tinyModel,
    types: {
      lesson: {
        ...lesson,
        count: 4,
        fields: {
          ...lesson.fields,
          date: { kind: "date", label: "Date", required: true, sample: { days: [-3, 3] } },
        },
      },
      seat: {
        ...seat,
        count: 4,
        fields: {
          ...seat.fields,
          lesson: {
            kind: "ref",
            label: "Lesson",
            required: true,
            entity: "lesson",
            cases: [{ when: { state: ["out"] }, parent: { field: "date", days: [-30, 0] } }],
          },
          note: {
            kind: "text",
            label: "Note",
            required: false,
            max: 20,
            names: "words",
            sample: { pool: ["Mat by the window"] },
            cases: [{ when: { state: ["out"] }, empty: true }],
          },
          booked: {
            kind: "date",
            label: "Booked",
            required: true,
            sample: { days: [-2, -1] },
            cases: [{ when: { state: ["out"], note: ["empty"] }, sample: { days: [-20, -10] } }],
          },
        },
      },
    },
  };
}

it("follows a record's state: its parent's date, an empty field, and a sample rule of its own", () => {
  const model = stateModel();
  const fixture = sampleRecords(model, "2026-11-21");
  expect(checkRecords(model, fixture)).toEqual([]);
  const lessons = Object.fromEntries(fixture.records.lesson!.map(({ id, values }) => [id, values.date]));
  for (const { values } of fixture.records.seat!) {
    if (values.state !== "out") continue;
    expect(String(lessons[String(values.lesson)]) <= "2026-11-21").toBe(true);
    expect(values.note).toBeNull();
    expect(dayGap("2026-11-21", String(values.booked))).toBeLessThanOrEqual(-10);
  }
  expect(fixture.records.seat!.some(({ values }) => values.state === "out")).toBe(true);
});

it("keeps given values and follows them with the state's rules", () => {
  const model = stateModel();
  const fixture = sampleRecords(model, "2026-11-21");
  const values = sampleValues(model, "seat", 0, "2026-11-21", (e) => fixture.records[e] ?? [], {
    state: "out",
  });
  expect(values.state).toBe("out");
  expect(values.note).toBeNull();
  expect(dayGap("2026-11-21", String(values.booked))).toBeLessThanOrEqual(-10);
});

it("reports a record against its state's rule", () => {
  const model = stateModel();
  const fixture = sampleRecords(model, "2026-11-21");
  const out = fixture.records.seat!.find(({ values }) => values.state === "out")!;
  out.values.booked = "2026-11-20";
  const future = fixture.records.lesson!.find(({ values }) => String(values.date) > "2026-11-21")!;
  out.values.lesson = future.id;
  expect(checkRecords(model, fixture)).toEqual([
    expect.stringContaining("its state needs lesson.date"),
    expect.stringContaining("the rule says -20 to -10"),
  ]);
  // A note on a seat that is out: no longer empty, so the booked rule is the usual one again.
  out.values.note = "Mat by the window";
  expect(checkRecords(model, fixture)).toEqual([
    expect.stringContaining("its state needs lesson.date"),
    expect.stringContaining("its state leaves it empty"),
  ]);
});

it("gives every parent one record first when the rule says every", () => {
  const seat = tinyModel.types.seat!;
  const model: PackModel = {
    ...tinyModel,
    types: {
      ...tinyModel.types,
      seat: {
        ...seat,
        fields: {
          ...seat.fields,
          lesson: { kind: "ref", label: "Lesson", required: true, entity: "lesson", sample: { every: true } },
        },
      },
    },
  };
  const fixture = sampleRecords(model, "2026-11-21");
  expect(fixture.records.seat!.slice(0, 2).map(({ values }) => values.lesson)).toEqual([
    "lesson_1",
    "lesson_2",
  ]);
  expect(checkRecords(model, fixture)).toEqual([]);
  for (const record of fixture.records.seat!) record.values.lesson = "lesson_1";
  expect(checkRecords(model, fixture)).toEqual([expect.stringContaining("nothing points at lesson_2")]);
});

it("points a ref to its own type at an earlier record, and a prerequisite before its task", () => {
  const fixture = sampleRecords(clubModel, "2026-11-21");
  expect(checkRecords(clubModel, fixture)).toEqual([]);
  const places = fixture.records.place!;
  expect(places[0]!.values.inside).toBeNull();
  places.forEach(({ values }, i) => {
    const at = places.findIndex(({ id }) => id === values.inside);
    expect(at).toBeLessThan(i);
  });
  const tasks = fixture.records.task!.map(({ id }) => id);
  for (const { values } of fixture.records.link!)
    expect(tasks.indexOf(String(values.after))).toBeLessThan(tasks.indexOf(String(values.task)));
  places[1]!.values.inside = places[2]!.id;
  fixture.records.link![0]!.values.after = fixture.records.link![0]!.values.task!;
  expect(checkRecords(clubModel, fixture)).toEqual([
    "place_2.inside: points at itself or a later record",
    "link_1.after: not before task",
  ]);
});

it("reports a required ref to its own type, an earlier rule across types and a missing identity", () => {
  const place = clubModel.types.place!;
  const broken: PackModel = {
    ...clubModel,
    roles: { runner: { name: "Runner", purpose: "Logs runs", identity: "nobody" } },
    types: {
      ...clubModel.types,
      place: {
        ...place,
        fields: {
          ...place.fields,
          inside: { kind: "ref", label: "Inside", required: true, entity: "place" },
        },
      },
      link: {
        ...clubModel.types.link!,
        fields: {
          ...clubModel.types.link!.fields,
          after: { kind: "ref", label: "After", required: true, entity: "task", sample: { earlier: "why" } },
        },
      },
    },
  };
  expect(checkModel(broken, {}, {}).problems).toEqual(
    expect.arrayContaining([
      "role runner: no identity type nobody",
      "place.inside: a ref to its own type is empty on the first record, so it is optional",
      "link.after: earlier than why, not a ref to task",
    ]),
  );
});
