import { createMeta, composeProbes } from "../recipe";
import type { ArchetypeMeta, HomeSlots } from "../recipe";

/** Timeline hours binds actual start/end intervals and links; List keeps additional required row facts. */
export const signature = {
  collection: [
    { c: "Timeline", style: "hours", source: "same_day_intervals" },
    { c: "List", source: "sectioned_records", variants: { group: "sections", overflow: "all" } },
    { c: "List", variants: { overflow: "all" } },
    { c: "Calendar", style: "week", variants: { emphasis: "quiet" } },
  ],
  summary: [{ c: "Stats", variants: { arrange: "grid" } }],
} as const satisfies HomeSlots;
const timelineHint = [
  "Use only the supplied dated events and calendar month/start/days/selected values. Mark their event dates. Timeline uses day style with supplied times and titles, and the date and detail in meta. On EVERY Timeline item end, tone and goto must be literal null, even when time and title have values; do not replace those nulls with end times, status tones or links. This is not hours style.",
];
export const meta = createMeta(
  "calendar",
  "Things by date",
  { week: "Calendar:week Timeline", month: "Calendar:month Note List" },
  {
    week: [
      ...timelineHint,
      "Use a specific screen title naming what is scheduled this week. Show the week Calendar under its supplied month and year, with tone good on event dates.",
      'Below the Calendar, list all the supplied events for that week in date and time order. Keep the names and times, then put the readable date and supplied purpose in each meta, e.g. "Nov 18 · Routine review". This is an agenda: done is null.',
      "Keep every event’s date and purpose visible. Emit literal null for Timeline.detail.",
    ],
    month: [
      "Use only the supplied dated events and calendar month/start/days/selected values. Mark their event dates with tone good in the month Calendar. This is a month overview, not a selected-day filter.",
      'Use a specific screen title naming what is scheduled and in which month, e.g. "November appointments".',
      'After month_calendar, use one Note explaining the dots and the next step: open an event below for its details. Then month_agenda, one List, shows every supplied event in the month in date and time order. Each row keeps the event title, a readable date and time in meta (e.g. "Nov 18 · 09:00"), and the supplied purpose in fact. Link goto to the supplied event id so the next action opens that event. Keep List detail and unrequested axes null. Do not imply that selecting a calendar date filters this full-month agenda.',
    ],
  },
) satisfies ArchetypeMeta;
export const defaults = meta.defaults;
export const probes = composeProbes(meta);
