import { createMeta, composeProbes } from "../recipe";
import type { ArchetypeMeta, HomeSlots } from "../recipe";
import type { ScreenLike } from "../../agent";

/** Lead with real metrics. Charts are alternatives, not required panels. */
export const signature = {
  summary: [
    { c: "Stats", variants: { arrange: "grid" } },
    { c: "Progress", style: "ring" },
    { c: "Streak", variants: { detail: "full" } },
    { c: "Sparkline", variants: { detail: "full" } },
    { c: "Bars" },
  ],
  highlight: [{ c: "Banner", source: "current_exception", variants: { tone: "neutral" } }],
  collection: [{ c: "List", variants: { lead: "none", trail: "chevron", overflow: "all" } }],
} as const satisfies HomeSlots;
export const meta = createMeta(
  "dashboard",
  "How things are going",
  { rings: "Segmented? Stats Progress:ring? Note List", charts: "Stats Bars Note List" },
  {
    rings: [
      'Include Progress only for a supplied completed amount and target for the same goal. Use style "ring", one bars item with label, value and of, and copy any supplied unit and deadline. The plant sample gives care intervals and locations, not logged work: omit Progress. A plant count may inform Stats, but is not progress.',
      "Include Segmented only if both Stats and Progress are present and offer useful alternative views. Bind one tab to each sibling id and supply an empty message for each tab.",
      "Use the Note for a short instruction explaining what opens from a List row. Give each row its own record link and keep its default navigation trail.",
      'For the plant sample, title the screen "Plant care schedules". Use Stats for the total plant count. Order the List by the supplied watering interval, shortest first, with the room and interval both in visible meta, e.g. "Kitchen · Every 3 days". Leave photo and icon null. A schedule is not a due date.',
    ],
    charts: [
      "Make the chart the focus. Compare a single supplied measure with a specific title and unit. Every column label must be at most four characters: for Basil, Fern and Monstera use Basi, Fern and Mons.",
      "Use Stats only for quantities supported by the cast, such as the count of records. A recurring interval does not say how many are due, overdue or complete. Do not assert those counts in Stats or the screen title without actual activity or due dates.",
      "Use the Note between Bars and List to explain the next step: open a record below to review its details. Columns are a comparison, not links: every point's icon and goto are null. In chart order, show the full names and a distinct supplied fact in one List, with each supplied record destination or record_<name> link. This makes the abbreviated labels identifiable and the next action explicit. Leave List detail and row mark null unless requested.",
      'For the plant sample, use "Watering schedules" as the screen title and "Watering interval (days)" as the Bars title. Set Bars detail to brief: the intervals are not additive, so their sum would mislead. Use the supplied rooms in the List and link each row to its plant record.',
    ],
  },
) satisfies ArchetypeMeta;
export const defaults = meta.defaults;
export const probes = composeProbes(meta);

export const dataViewExample = {
  id: "walk_dashboard",
  components: [
    { id: "heading", c: "Header", title: "This week's walks" },
    {
      id: "view",
      c: "Segmented",
      options: [
        { label: "Summary", view: { panel: "summary", empty: "No walk measures yet" } },
        { label: "Weekly goal", view: { panel: "goal", empty: "No goal set for this week" } },
        { label: "Last week", view: { empty: "No walks logged last week" } },
      ],
    },
    {
      id: "summary",
      c: "Stats",
      tiles: [
        { label: "Completed", value: "2" },
        { label: "Target", value: "5" },
      ],
    },
    { id: "goal", c: "Progress", style: "ring", bars: [{ label: "Weekly walk goal", value: 2, of: 5 }] },
    {
      id: "walks",
      c: "List",
      rows: [
        { title: "Park walk", meta: "Monday", goto: "park_walk" },
        { title: "River walk", meta: "Wednesday", goto: "river_walk" },
      ],
    },
  ],
} satisfies ScreenLike;
