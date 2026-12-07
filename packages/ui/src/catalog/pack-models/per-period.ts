import type { Per } from "./model-schema";
import { dayGap, shiftDay, type SampleRecord } from "./sample-records";

/** The first day of each of a `per` source's periods, and the day after the last one. */
export function periodStarts(
  source: Pick<Per, "per" | "from" | "monday" | "periods">,
  today: string,
): string[] {
  let start = shiftDay(today, source.from);
  if (source.monday || source.per === "week")
    start = shiftDay(start, -((new Date(`${start}T00:00:00Z`).getUTCDay() + 6) % 7));
  if (source.per === "month") start = `${start.slice(0, 7)}-01`;
  return Array.from({ length: source.periods + 1 }, (_, i) => {
    if (source.per === "day") return shiftDay(start, i);
    if (source.per === "week") return shiftDay(start, 7 * i);
    const month = Number(start.slice(5, 7)) - 1 + i;
    const year = Number(start.slice(0, 4)) + Math.floor(month / 12);
    return `${year}-${String((month % 12) + 1).padStart(2, "0")}-01`;
  });
}

/**
 * A `per` source's values: per period, how many records fall in it, the sum of their `sum` field, or (`any`) whether
 * one does; split into lists of `split` when asked. Periods before the first record or after today still count (0).
 */
export function perPeriod(
  source: Per,
  today: string,
  records: readonly SampleRecord[],
  valueOf: (record: SampleRecord) => unknown,
): (number | boolean)[] | (number | boolean)[][] {
  const starts = periodStarts(source, today);
  const totals = starts.slice(0, -1).map((from, i) => {
    const inside = records.filter((record) => {
      const day = String(record.values[source.date] ?? "").slice(0, 10);
      return day.length === 10 && dayGap(from, day) >= 0 && dayGap(day, starts[i + 1]!) > 0;
    });
    if (source.any) return inside.length > 0;
    if (source.sum === undefined) return inside.length;
    const sum = inside.reduce((total, record) => {
      const value = valueOf(record);
      return typeof value === "number" ? total + value : total;
    }, 0);
    return Math.round(sum * 1000) / 1000;
  });
  if (!source.split) return totals;
  const split = source.split;
  return Array.from({ length: Math.ceil(totals.length / split) }, (_, i) =>
    totals.slice(i * split, (i + 1) * split),
  );
}
