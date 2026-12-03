import { localeOf } from "../../../catalog";

/** ISO weekday: 1 is Monday and 7 is Sunday. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

const utc = (date: string) => new Date(`${date}T00:00:00Z`);
const iso = (date: Date) => date.toISOString().slice(0, 10);
const isoWeekday = (date: Date) => (((date.getUTCDay() + 6) % 7) + 1) as Weekday;

/** `YYYY-MM` of a `YYYY-MM-DD` date. */
export const monthOf = (date: string) => date.slice(0, 7);

/** A date moved by whole days. */
export function addDays(date: string, days: number): string {
  const moved = utc(date);
  moved.setUTCDate(moved.getUTCDate() + days);
  return iso(moved);
}

/** A month moved by whole months, as `YYYY-MM`. */
export function shiftMonth(month: string, months: number): string {
  const [year, index] = month.split("-").map(Number) as [number, number];
  return iso(new Date(Date.UTC(year, index - 1 + months, 1))).slice(0, 7);
}

/** The same day number in another month, clamped to that month's last day. */
export function sameDayIn(date: string, months: number): string {
  const month = shiftMonth(monthOf(date), months);
  const last = Number(addDays(`${shiftMonth(month, 1)}-01`, -1).slice(8));
  return `${month}-${String(Math.min(Number(date.slice(8)), last)).padStart(2, "0")}`;
}

/** The first and last date of the week holding `date`. */
export function weekEdges(date: string, firstDay: Weekday): [string, string] {
  const back = (isoWeekday(utc(date)) - firstDay + 7) % 7;
  const start = addDays(date, -back);
  return [start, addDays(start, 6)];
}

/** One month as rows of seven slots starting on `firstDay`; `null` before day 1 and after the last day. */
export function monthCells(month: string, firstDay: Weekday): (string | null)[] {
  const first = utc(`${month}-01`);
  const lead = (isoWeekday(first) - firstDay + 7) % 7;
  const days = Number(addDays(`${shiftMonth(month, 1)}-01`, -1).slice(8));
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= days; day += 1) cells.push(`${month}-${String(day).padStart(2, "0")}`);
  while (cells.length % 7) cells.push(null);
  return cells;
}

// CLDR first days for regions that do not start on Monday, for engines without Intl week data.
const sundayRegions =
  "AG AS BD BR BS BT BW BZ CA CN CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW".split(
    " ",
  );
const saturdayRegions = "AE AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY".split(" ");

type WeekLocale = Intl.Locale & {
  getWeekInfo?: () => { firstDay: number };
  weekInfo?: { firstDay: number };
};

/** The first day of the week in the screen language's region (Monday when it cannot be told). */
export function weekStartOf(lang?: string): Weekday {
  try {
    const locale = new Intl.Locale(localeOf(lang)).maximize() as WeekLocale;
    const first = locale.getWeekInfo?.().firstDay ?? locale.weekInfo?.firstDay;
    if (first && first >= 1 && first <= 7) return first as Weekday;
    const region = locale.region ?? "";
    return sundayRegions.includes(region) ? 7 : saturdayRegions.includes(region) ? 6 : 1;
  } catch {
    return 1;
  }
}

/** Whether the screen language reads the time of day on a 12-hour clock. */
export function uses12Hours(lang?: string): boolean {
  const cycle = new Intl.DateTimeFormat(localeOf(lang), { hour: "numeric" }).resolvedOptions().hourCycle;
  return cycle === "h11" || cycle === "h12";
}

const format = (lang: string | undefined, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(localeOf(lang), { ...options, timeZone: "UTC" });

/** Weekday column headings in display order: a narrow initial and the full name for screen readers. */
export function weekdayHeadings(lang: string | undefined, firstDay: Weekday) {
  const narrow = format(lang, { weekday: "narrow" });
  const long = format(lang, { weekday: "long" });
  // 2024-01-01 is a Monday.
  return Array.from({ length: 7 }, (_, index) => {
    const day = utc(addDays("2024-01-01", (firstDay - 1 + index) % 7));
    return { initial: narrow.format(day), name: long.format(day) };
  });
}

/** "December 2026" in the screen language. */
export const monthTitle = (month: string, lang?: string) =>
  format(lang, { month: "long", year: "numeric" }).format(utc(`${month}-01`));

/** A day's full spoken name, "Saturday, December 5, 2026". */
export const dayName = (date: string, lang?: string) => format(lang, { dateStyle: "full" }).format(utc(date));

/** A day's short visible name, "Sat, Dec 5". */
export const dayShort = (date: string, lang?: string) =>
  format(lang, { weekday: "short", month: "short", day: "numeric" }).format(utc(date));

/** The day number as the screen language writes it. */
export const dayNumber = (date: string, lang?: string) => format(lang, { day: "numeric" }).format(utc(date));

/** The screen language's two day periods, morning first ("AM", "PM"). */
export function dayPeriods(lang?: string): [string, string] {
  const hour12 = format(lang, { hour: "numeric", hourCycle: "h12" });
  const period = (hour: number) =>
    hour12.formatToParts(new Date(Date.UTC(2000, 0, 1, hour))).find((part) => part.type === "dayPeriod")
      ?.value ?? "";
  return [period(9), period(21)];
}

/** Today as `YYYY-MM-DD` and the time rounded up to `step` minutes as `HH:MM`, on the device clock. */
export function deviceNow(step: number, at = new Date()) {
  const date = `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, "0")}-${String(at.getDate()).padStart(2, "0")}`;
  const minutes = Math.min(23 * 60 + 55, Math.ceil((at.getHours() * 60 + at.getMinutes()) / step) * step);
  const time = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  return { date, time };
}
