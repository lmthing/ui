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
  { week: "Calendar:week Timeline", month: "Calendar:month Note Timeline" },
  {
    week: [
      ...timelineHint,
      "Use a specific screen title naming what is scheduled this week. Show the week Calendar under its supplied month and year, with tone good on event dates.",
      'Below the Calendar, list all the supplied events for that week in date and time order. Keep the names and times, then put the readable date and supplied purpose in each meta, e.g. "Nov 18 · Routine review". This is an agenda: done is null.',
      "Keep every event’s date and purpose visible. Emit literal null for Timeline.detail.",
    ],
    month: [
      ...timelineHint,
      'Use a specific screen title naming what is scheduled and in which month, e.g. "November appointments".',
      'Show the full Calendar as month_calendar with the supplied month, year and selected date. Use tone good on event dates. Follow it with one Note introducing the month agenda and its total event count; that same Note explains that dots mark event dates, not a separate heading. Then month_agenda, a Timeline, shows every supplied event in this month in date and time order, not just the selected day. Keep each event’s readable date and actual purpose in meta, e.g. "Nov 18 · Routine review". The agenda is the whole month and does not filter when a date is selected. Keep Timeline.detail and every item’s done null.',
    ],
  },
) satisfies ArchetypeMeta;
export const defaults = meta.defaults;
export const probes = composeProbes(meta);
