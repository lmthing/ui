import { createMeta, composeProbes } from "../recipe";
import type { ArchetypeMeta, DetailSlots } from "../recipe";

/** Shared record-detail preferences, independent of the role's home priority. */
export const signature = {
  header: [
    { c: "Card", source: "record_with_photo", variants: { media: "cover", detail: "full" } },
    { c: "Profile" },
    { c: "Photo", variants: { detail: "full" } },
    { c: "Card", variants: { media: "none", detail: "full" } },
  ],
  facts: [{ c: "KeyValue", variants: { lead: "none" } }, { c: "Stats" }],
  related: [
    { c: "Timeline", style: "record", source: "record_history" },
    { c: "List", variants: { overflow: "all" } },
  ],
  actions: [{ c: "Button", source: "required_action" }],
} as const satisfies DetailSlots;
const action =
  "Use a primary Button only for a specific requested task on this record. A read-only detail needs no Button. Never use the Button to go back.";
export const meta = createMeta(
  "detail",
  "One thing, fully",
  {
    facts: "KeyValue Note Button?",
    media: "Photo|Note KeyValue Button?",
    progress: "Progress:ring KeyValue Button?",
  },
  {
    facts: [
      "Choose one supplied record and use its name as the screen title. KeyValue shows that record's actual fields, not facts about other records. The Note can explain a supplied fact such as a recurring care interval; it is not a generic sample-data disclaimer. A recurring interval does not mean the action is due today.",
      action,
    ],
    media: [
      "Use the record name as the screen title and its supplied image in Photo. Never substitute generic or invented imagery. If no image is supplied, use Note instead of Photo for one grounded contextual detail; KeyValue shows other actual fields without repeating the caption or Note. Do not add a Hero: the record name already leads.",
      action,
    ],
    progress: [
      "Use the project name as the screen title and one total-project measurement in Progress, not progress for a selected piece. Copy the completed amount, total, unit and any supplied due date; Progress calculates what remains. In KeyValue include the supplied next milestone and other useful facts, without repeating the figures. Do not add a Hero when Progress already leads.",
      'If no completed amount and target are supplied, leave Progress.style "ring" with bars: [] and sub null. In the supplied plant sample, care intervals are schedules, not watering logs, and the number of plants is not progress. Show only Fern, with screen title "Fern" and its Room and Care schedule in KeyValue. Do not repeat its name in KeyValue or invent Add/Edit actions, a goal or a deadline.',
      action,
    ],
  },
) satisfies ArchetypeMeta;
export const defaults = meta.defaults;
export const probes = composeProbes(meta);
