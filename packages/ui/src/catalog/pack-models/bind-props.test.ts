import { expect, it } from "vitest";
import { bindProps, resolvePath } from "./bind-props";
import { sampleRecords } from "./sample-records";
import { clubModel, tinyModel } from "./tiny-model.test-data";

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

it("builds lists, sums, periods, months, nested inputs and host inputs from the samples", () => {
  const today = "2026-11-21";
  const fixture = sampleRecords(clubModel, today);
  const runs = fixture.records.run!;
  const mine = runs.filter(({ values }) => values.member === "member_1");
  const input = bindProps(clubModel, fixture, {
    component: "Challenge",
    roles: ["runner"],
    shows: "one",
    type: "member",
    props: {
      kms: { list: "run", via: "member", order: "day", value: "km" },
      lastTwo: { list: "run", via: "member", order: "day", value: "km", last: 2 },
      total: { sum: "run", field: "km" },
      mine: { sum: "run", field: "km", where: { member: ["me"] } },
      fees: { sum: "run", field: "fee", where: { fee: ["set"] } },
      week: { per: "day", rows: "run", date: "day", from: 0, monday: true, periods: 7, any: true },
      perDay: { per: "day", rows: "run", date: "day", from: -13, periods: 14, sum: "km", split: 7 },
      month: { today: 0, month: true },
      start: { object: { name: "name", playing: { host: "playing" } } },
      top: {
        rows: "member",
        cells: { name: "name", km: { sum: "run", field: "km", via: "member" } },
        rank: "km",
        limit: 2,
      },
    },
    actions: {},
  });
  const byDay = [...mine].sort((a, b) => String(a.values.day).localeCompare(String(b.values.day)));
  expect(input.kms).toEqual(byDay.map(({ values }) => values.km));
  expect(input.lastTwo).toEqual(byDay.slice(-2).map(({ values }) => values.km));
  const total = runs.reduce((sum, { values }) => sum + Number(values.km), 0);
  expect(input.total).toBeCloseTo(total);
  expect(input.mine).toBeCloseTo(mine.reduce((sum, { values }) => sum + Number(values.km), 0));
  expect(input.fees).toBeCloseTo(runs.reduce((sum, { values }) => sum + Number(values.fee ?? 0), 0) / 100);
  // Monday 16 November to Sunday 22: runs only fall up to today, so Sunday is empty.
  const week = input.week as boolean[];
  expect(week).toHaveLength(7);
  expect(week[6]).toBe(false);
  expect(week.slice(0, 6)).toEqual(
    ["16", "17", "18", "19", "20", "21"].map((d) => runs.some(({ values }) => values.day === `2026-11-${d}`)),
  );
  // Two weeks of days whose sums add up to every run.
  const grid = input.perDay as number[][];
  expect(grid.map((week) => week.length)).toEqual([7, 7]);
  expect(grid.flat().reduce((a, b) => a + b, 0)).toBeCloseTo(total);
  expect(input.month).toBe("2026-11");
  expect(input.start).toEqual({ name: "Ana", playing: true });
  const top = input.top as { name: string; km: number }[];
  expect(top).toHaveLength(2);
  expect(top[0]!.km).toBeGreaterThanOrEqual(top[1]!.km);
});
