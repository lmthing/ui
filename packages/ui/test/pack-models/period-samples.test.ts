import { expect, it } from "vitest";
import { bindProps, checkRecords, packModels, sampleRecords, type PackModel } from "@lmthing/ui/catalog";

function placement(model: PackModel, component: string, today: string) {
  const fixture = sampleRecords(model, today);
  expect(checkRecords(model, fixture)).toEqual([]);
  return {
    fixture,
    props: bindProps(
      model,
      fixture,
      model.uses.find((use) => use.component === component)!,
    ),
  };
}

it.each([
  ["Monday", "2026-12-07", 1],
  ["Wednesday", "2026-12-09", 3],
  ["Sunday", "2026-12-13", 7],
] as const)("shows elapsed days and no future activity on %s", (_, today, elapsed) => {
  const monday = "2026-12-07";
  const timesheet = placement(packModels.team, "Timesheet", today);
  expect(timesheet.props.period).toBe("This week");
  const rows = timesheet.props.rows as { hours: number[]; approved: boolean }[];
  for (const row of rows) {
    expect(row.hours[0]).toBeGreaterThan(0);
    expect(row.hours.slice(elapsed)).toEqual(Array(7 - elapsed).fill(0));
    expect(row.approved).toBe(false);
  }
  for (const { values } of timesheet.fixture.records.entry!)
    expect(String(values.date) >= monday && String(values.date) <= today).toBe(true);

  const habits = placement(packModels.health, "HabitGrid", today);
  for (const habit of habits.props.habits as { days: boolean[] }[]) {
    expect(habit.days[0]).toBe(true);
    expect(habit.days.slice(elapsed)).toEqual(Array(7 - elapsed).fill(false));
  }
  const dates = habits.fixture.records.check_in!.map(({ values }) => String(values.date));
  expect(dates.every((date) => date >= "2026-11-30" && date <= today)).toBe(true);
  expect(dates.some((date) => date < monday)).toBe(elapsed < 7);

  const heatmap = placement(packModels.data, "Heatmap", today);
  const weeks = heatmap.props.weeks as number[][];
  expect(weeks).toHaveLength(4);
  expect(new Set(weeks.slice(0, 3).flat()).size).toBeGreaterThan(1);
  expect(weeks.every((week) => week.some((count) => count > 0))).toBe(true);
  expect(weeks[3]![0]).toBeGreaterThan(0);
  expect(weeks[3]!.slice(elapsed)).toEqual(Array(7 - elapsed).fill(0));
  expect(weeks.flat().reduce((total, count) => total + count, 0)).toBe(heatmap.fixture.records.order!.length);
});

it("samples from the first of the month through today, including in a short month", () => {
  const model: PackModel = structuredClone(packModels.team);
  model.types.entry!.fields.date = {
    kind: "date",
    label: "Day",
    required: true,
    sample: { period: "month", days: [0, 30], values: [0, 13, 30] },
  };
  const fixture = sampleRecords(model, "2026-02-28");
  const entries = fixture.records.entry!;
  expect(entries.slice(0, 3).map(({ values }) => values.date)).toEqual([
    "2026-02-01",
    "2026-02-14",
    "2026-02-28",
  ]);
  expect(checkRecords(model, fixture)).toEqual([]);
  entries[0]!.values.date = "2026-03-01";
  expect(checkRecords(model, fixture)).toEqual(["entry_1.date: outside its sampled month days"]);
});
