import { appointmentDate, size, timeOfDayLine, wordsFor, type PhotoInput } from "../../../catalog";
import { teamWordsFor } from "../lang";

type Shift = {
  id?: string;
  person: number;
  day: number;
  from: string;
  to: string;
  role?: string | undefined;
  station?: string | undefined;
};
type Schedule = { week: string; people: readonly { name: string }[]; shifts: readonly Shift[] };
const oneLine = (value: string) => value.replace(/[\r\n\u2028\u2029]+/g, " ");

/** Allow three controls for staff names and two per weekday. */
export const rosterFitsWeek = (width: number | undefined) =>
  width !== undefined && width >= size.control.md * (3 + 2 * 7);

export function rosterAgenda<T extends Shift>(shifts: readonly T[], lang?: string) {
  return rosterDays(shifts, lang).map((day, index) => ({
    ...day,
    shifts: shifts.filter((shift) => shift.day === index).sort((a, b) => a.from.localeCompare(b.from)),
  }));
}

export const rosterPortrait = (name: string, photo: PhotoInput | undefined) =>
  ({ photo, monogram: name });

export const rosterWeek = (week: string, lang?: string) =>
  teamWordsFor(lang).roster.week(appointmentDate(week, lang));

export const rosterDayHeading = (date: string, lang?: string) => appointmentDate(date, lang);

function rosterLocalDate(now: Date) {
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())).toISOString().slice(0, 10);
}

function dayOfWeek(week: string, date: string) {
  return (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${week}T00:00:00Z`)) / 86_400_000;
}

export function rosterDateInWeek(week: string, date: string) {
  const day = dayOfWeek(week, date);
  return day >= 0 && day < 7;
}

type DayInput<T> = { style?: string; week: string; date?: string | undefined; shifts: readonly T[] };

export function projectRosterDay<T extends Shift>(
  input: DayInput<T>,
  now: number,
): { rosterDate?: string; shifts?: T[] } {
  if (input.style !== "day") return {};
  const rosterDate = input.date ?? rosterLocalDate(new Date(now));
  const day = dayOfWeek(input.week, rosterDate);
  return { rosterDate, shifts: input.shifts.filter((shift) => shift.day === day) };
}

export function rosterDayWake(input: Readonly<Record<string, unknown>>, now: number) {
  if (input.style !== "day" || input.date !== undefined) return;
  return new Date(now).setHours(24, 0, 0, 0);
}

export function shiftsByStation<T extends Shift>(shifts: readonly T[]) {
  const groups = new Map<string | undefined, T[]>();
  for (const shift of shifts) {
    const key = shift.station && oneLine(shift.station);
    const group = groups.get(key);
    if (group) group.push(shift);
    else groups.set(key, [shift]);
  }
  return Array.from(groups, ([station, shifts]) => ({
    station,
    shifts: shifts.sort((a, b) => a.from.localeCompare(b.from)),
  }));
}

export function rosterDays(shifts: readonly Shift[], lang?: string) {
  const { weekdayNames, weekdayShort } = wordsFor(lang);
  const covered = new Set(shifts.map(({ day }) => day));
  return weekdayNames.map((label, day) => ({
    id: String(day),
    label,
    short: weekdayShort[day]!,
    uncovered: !covered.has(day),
  }));
}

export function rosterCover(days: ReturnType<typeof rosterDays>, lang?: string) {
  const gaps = days.filter(({ uncovered }) => uncovered).map(({ short }) => short);
  return gaps.length ? teamWordsFor(lang).roster.coverReading(gaps) : undefined;
}

/** Compare calendar dates, not elapsed time: a local day can be 23 or 25 hours. */
export function rosterToday(week: string, now: Date) {
  const localDate = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const day = (localDate - Date.parse(`${week}T00:00:00Z`)) / 86_400_000;
  return day >= 0 && day < 7 ? String(day) : undefined;
}

export function shiftsByPerson<T extends Shift>(people: Schedule["people"], shifts: readonly T[]) {
  const rows = people.map(() => [] as { shift: T; index: number }[]);
  shifts.forEach((shift, index) => rows[shift.person]?.push({ shift, index }));
  for (const row of rows)
    row.sort((a, b) => a.shift.day - b.shift.day || a.shift.from.localeCompare(b.shift.from));
  return rows;
}

export function rosterShift({ from, to, role }: Shift, brief: boolean, lang?: string) {
  const words = teamWordsFor(lang).roster;
  const time = words.time(timeOfDayLine(from, lang), timeOfDayLine(to, lang));
  return { time, role: brief || !role ? undefined : oneLine(role) };
}

export function rosterReading(input: unknown, _state: unknown, lang?: string): string[] {
  const { week, people, shifts, detail, rosterDate } = input as Schedule & {
    detail?: "full" | "brief";
    rosterDate?: string;
  };
  const words = teamWordsFor(lang).roster;
  if (rosterDate) {
    const groups = shiftsByStation(shifts).map(({ station, shifts: rows }) => {
      const names = rows.map((row) => {
        const { time, role } = rosterShift(row, detail === "brief", lang);
        return words.shiftReading(oneLine(people[row.person]!.name), words.shift(time, role), row.id ?? "");
      });
      return words.personReading(station ?? words.unassigned, names);
    });
    return [rosterDayHeading(rosterDate, lang), ...(groups.length ? groups : [words.empty])];
  }
  if (!shifts.length) return [rosterWeek(week, lang), words.empty];
  const days = rosterDays(shifts, lang);
  const rows = shiftsByPerson(people, shifts).map((schedule, person) => {
    const details = schedule.map(({ shift, index }) => {
      const { time, role } = rosterShift(shift, detail === "brief", lang);
      return words.shiftReading(days[shift.day]!.short, words.shift(time, role), `r${index + 1}`);
    });
    return words.personReading(oneLine(people[person]!.name), details);
  });
  const heading = words.columnsReading(
    words.staff,
    days.map(({ label }) => label),
  );
  const cover = rosterCover(days, lang);
  // The shared reader appends actions, but staff summaries have their own lines.
  return [[rosterWeek(week, lang), heading, ...rows, ...(cover ? [cover] : []), words.scrollHint].join("\n")];
}
