import { describe, expect, it } from "vitest";
import {
  addDays,
  dayName,
  dayPeriods,
  deviceNow,
  monthCells,
  monthTitle,
  sameDayIn,
  shiftMonth,
  uses12Hours,
  weekEdges,
  weekStartOf,
  weekdayHeadings,
} from "./calendar-math";

describe("calendar math", () => {
  it("lays a month out from the locale's first weekday", () => {
    const monday = monthCells("2026-12", 1);
    expect(monday.slice(0, 2)).toEqual([null, "2026-12-01"]);
    expect(monday.length % 7).toBe(0);
    const sunday = monthCells("2026-12", 7);
    expect(sunday.slice(0, 3)).toEqual([null, null, "2026-12-01"]);
    expect(sunday.filter(Boolean)).toHaveLength(31);
    expect(monthCells("2026-02", 7).filter(Boolean)).toHaveLength(28);
    expect(monthCells("2028-02", 1).filter(Boolean)).toHaveLength(29);
  });

  it("moves days, weeks and months across edges", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(sameDayIn("2026-01-31", 1)).toBe("2026-02-28");
    expect(sameDayIn("2026-03-15", -1)).toBe("2026-02-15");
    expect(weekEdges("2026-12-03", 1)).toEqual(["2026-11-30", "2026-12-06"]);
    expect(weekEdges("2026-12-03", 7)).toEqual(["2026-11-29", "2026-12-05"]);
  });

  it("reads week start, clock and names from the screen language", () => {
    expect(weekStartOf("en")).toBe(7);
    expect(weekStartOf("en-GB")).toBe(1);
    expect(weekStartOf("fr-FR")).toBe(1);
    expect(weekStartOf("not a tag")).toBe(weekStartOf("en"));
    expect(uses12Hours("en")).toBe(true);
    expect(uses12Hours("fr-FR")).toBe(false);
    const sunday = weekdayHeadings("en", 7);
    expect(sunday[0]).toEqual({ initial: "S", name: "Sunday" });
    expect(weekdayHeadings("fr-FR", 1)[0]!.name).toBe("lundi");
    expect(monthTitle("2026-12", "en")).toBe("December 2026");
    expect(dayName("2026-12-05", "en")).toBe("Saturday, December 5, 2026");
    expect(dayPeriods("en")).toEqual(["AM", "PM"]);
  });

  it("rounds the device time up to the step", () => {
    expect(deviceNow(5, new Date(2026, 11, 3, 9, 2))).toEqual({ date: "2026-12-03", time: "09:05" });
    expect(deviceNow(5, new Date(2026, 11, 3, 23, 58)).time).toBe("23:55");
  });
});
