import { expect, it } from "vitest";
import { bindProps, resolvePath } from "./bind-props";
import { sampleRecords } from "./sample-records";
import { tinyModel } from "./tiny-model.test-data";

it("builds an input from records alone: refs, money in major units, child rows, counts and instants", () => {
  const fixture = sampleRecords(tinyModel, "2026-11-21");
  const lesson = fixture.records.lesson![0]!;
  const input = bindProps(tinyModel, fixture, {
    component: "ClassRoster",
    roles: ["staff"],
    shows: "one",
    type: "lesson",
    props: {
      title: "name",
      price: "price",
      at: { join: ["date", "time"] },
      seats: { count: "seat", via: "lesson" },
      people: {
        rows: "seat",
        via: "lesson",
        cells: { name: "who", state: { label: "state" }, lesson: "lesson.name" },
      },
    },
    actions: {},
  });
  const seats = fixture.records.seat!.filter(({ values }) => values.lesson === lesson.id);
  expect(input).toMatchObject({
    title: lesson.values.name,
    price: Number(lesson.values.price) / 100,
    at: `${lesson.values.date}T${lesson.values.time}:00Z`,
    seats: seats.length,
  });
  expect(input.people).toHaveLength(seats.length);
  expect(resolvePath(tinyModel, "seat", "lesson.price")?.field.kind).toBe("money");
});
