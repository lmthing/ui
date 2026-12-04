import { describe, expect, it } from "vitest";
import { clock, isoDate, isoDateTime } from "../../../catalog";
import { parseTypedTime, readTemporal, writeTemporal } from "./temporal-value";

// The same rule as Field's `fits` for its date and time kinds.
const fieldAccepts = (kind: "date" | "time", value: string) =>
  (kind === "date" ? isoDate : clock).safeParse(value).success || isoDateTime.safeParse(value).success;

describe("temporal values", () => {
  it("splits dates, times and instants and keeps the source offset", () => {
    expect(readTemporal("2026-12-05")).toEqual({ date: "2026-12-05", offset: "", instant: false });
    expect(readTemporal("09:00")).toEqual({ time: "09:00", offset: "", instant: false });
    expect(readTemporal("2026-11-30T09:00:00Z")).toEqual({
      date: "2026-11-30",
      time: "09:00",
      offset: "Z",
      instant: true,
    });
    expect(readTemporal("2026-11-30T09:00-05:00").offset).toBe("-05:00");
    expect(readTemporal("2026-11-30T09:00").instant).toBe(true);
    expect(readTemporal("Fern")).toEqual({ offset: "", instant: false });
    expect(readTemporal("2026-02-30")).toEqual({ offset: "", instant: false });
  });

  it("writes values the Field schema accepts", () => {
    const date = writeTemporal({ date: "2026-12-07", offset: "", instant: false })!;
    expect(date).toBe("2026-12-07");
    expect(fieldAccepts("date", date)).toBe(true);
    const time = writeTemporal({ time: "18:45", offset: "", instant: false })!;
    expect(fieldAccepts("time", time)).toBe(true);
    for (const offset of ["", "Z", "+02:00"]) {
      const instant = writeTemporal({ date: "2026-12-07", time: "18:45", offset, instant: true })!;
      expect(instant).toBe(`2026-12-07T18:45${offset}`);
      expect(fieldAccepts("date", instant)).toBe(true);
      expect(fieldAccepts("time", instant)).toBe(true);
    }
    expect(writeTemporal({ date: "2026-12-07", offset: "Z", instant: true })).toBeUndefined();
  });

  it("reads typed times in 12 and 24 hour forms", () => {
    const periods = ["AM", "PM"] as const;
    expect(parseTypedTime("9", periods)).toBe("09:00");
    expect(parseTypedTime("930", periods)).toBe("09:30");
    expect(parseTypedTime("9:30 pm", periods)).toBe("21:30");
    expect(parseTypedTime("9:30 P.M.", periods)).toBe("21:30");
    expect(parseTypedTime("12:15 am", periods)).toBe("00:15");
    expect(parseTypedTime("12 pm", periods)).toBe("12:00");
    expect(parseTypedTime("21.30", periods)).toBe("21:30");
    expect(parseTypedTime("21h30", periods)).toBe("21:30");
    expect(parseTypedTime("9:3", periods)).toBeUndefined();
    expect(parseTypedTime("24:00", periods)).toBeUndefined();
    expect(parseTypedTime("13 pm", periods)).toBeUndefined();
    expect(parseTypedTime("9:30 later", periods)).toBeUndefined();
    expect(parseTypedTime("9:30 nachm.", ["vorm.", "nachm."])).toBe("21:30");
  });
});
