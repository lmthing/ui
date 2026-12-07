import { compactMoneyLine, type AppCurrency } from "../../../catalog";
import { teamWordsFor } from "../lang";
import { shiftSchedule } from "./Shift";

type Shift = Parameters<typeof shiftSchedule>[0] & { pay?: number | undefined };
type Detail = "full" | "brief";

/** A shift's copy; its pay in the app's currency when the host has one. */
export function openShiftLines(
  shift: Shift,
  detail: Detail | undefined,
  lang?: string,
  currency?: AppCurrency,
) {
  const { openShift, shiftTimeSeparator } = teamWordsFor(lang);
  return {
    ...shiftSchedule(shift, lang),
    pay:
      detail === "brief" || shift.pay === undefined ? undefined : compactMoneyLine(shift.pay, currency, lang),
    timeSeparator: shiftTimeSeparator,
    detailSeparator: openShift.detailSeparator,
  };
}

export function openShiftReading(
  input: { shifts: Shift[]; detail?: Detail },
  lang?: string,
  currency?: AppCurrency,
) {
  const { openShift } = teamWordsFor(lang);
  const shifts = input.shifts.map((shift, index) => {
    const { date, range, pay, detailSeparator } = openShiftLines(shift, input.detail, lang, currency);
    return `r${index + 1} ${date} ${range}${pay === undefined ? "" : `${detailSeparator}${pay}`}`;
  });
  return [...shifts, openShift.claim];
}
