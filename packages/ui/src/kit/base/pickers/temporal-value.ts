import { clock, isoDate, isoDateTime } from "../../../catalog";

/** A field value split into what a picker edits: a calendar date, a time of day and a kept offset. */
export type TemporalParts = {
  date?: string | undefined;
  time?: string | undefined;
  /** `Z`, `+02:00` or empty; an instant keeps its source offset when it is edited. */
  offset: string;
  /** The value names a date and a time together. */
  instant: boolean;
};

const instantPattern = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:\d{2})?$/;

/** Split a stored field value; anything that is not a valid date, time or instant gives empty parts. */
export function readTemporal(value: string | undefined): TemporalParts {
  const text = value?.trim() ?? "";
  const instant = isoDateTime.safeParse(text).success ? instantPattern.exec(text) : null;
  if (instant) return { date: instant[1], time: instant[2], offset: instant[3] ?? "", instant: true };
  if (isoDate.safeParse(text).success) return { date: text, offset: "", instant: false };
  if (clock.safeParse(text).success) return { time: text, offset: "", instant: false };
  return { offset: "", instant: false };
}

/** The wire value for picked parts, in the form the Field schema validates. */
export function writeTemporal(parts: TemporalParts): string | undefined {
  if (parts.instant)
    return parts.date && parts.time ? `${parts.date}T${parts.time}${parts.offset}` : undefined;
  return parts.date ?? parts.time;
}

const two = (value: number) => String(value).padStart(2, "0");

/** `HH:MM` from a 24-hour hour and a minute. */
export function clockOf(hour: number, minute: number): string {
  return `${two(hour)}:${two(minute)}`;
}

/** Hour and minute of an `HH:MM` value. */
export function clockParts(time: string): { hour: number; minute: number } {
  const [hour, minute] = time.split(":").map(Number) as [number, number];
  return { hour, minute };
}

/**
 * A typed time of day as `HH:MM`: `9`, `930`, `9:30`, `21.30`, `9:30 pm` or the screen language's own
 * day periods. Returns undefined while the text is not yet a whole time.
 */
export function parseTypedTime(text: string, periods: readonly [string, string]): string | undefined {
  const lower = text.trim().toLowerCase().replace(/\s+/g, " ");
  const [am, pm] = periods.map((period) => period.toLowerCase().replace(/\./g, ""));
  const plain = lower.replace(/(\d)\.(\d)/g, "$1:$2").replace(/\./g, "");
  const match = /^(\d{1,2})(?:[:h ]?(\d{2}))?\s*(\D*)$/.exec(plain);
  if (!match) return undefined;
  const period = match[3]!.trim();
  const isAm = period !== "" && (period === am || /^a(?:m)?$/.test(period));
  const isPm = period !== "" && (period === pm || /^p(?:m)?$/.test(period));
  if (period !== "" && !isAm && !isPm) return undefined;
  let hour = Number(match[1]);
  const minute = match[2] === undefined ? 0 : Number(match[2]);
  if (minute > 59) return undefined;
  if (isAm || isPm) {
    if (hour < 1 || hour > 12) return undefined;
    hour = (hour % 12) + (isPm ? 12 : 0);
  } else if (hour > 23) return undefined;
  return clockOf(hour, minute);
}
