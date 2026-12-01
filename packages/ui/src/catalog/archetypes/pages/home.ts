import { createMeta, composeProbes } from "../recipe";
import type { ArchetypeMeta, HomeSlots } from "../recipe";

/** Graph home: lead with the next relevant record, not a generic heading. */
export const signature = {
  highlight: [
    { c: "Card", source: "next_record_with_photo", variants: { emphasis: "hero", media: "cover" } },
    { c: "Card", source: "next_record", variants: { emphasis: "hero", media: "none" } },
  ],
  summary: [{ c: "Stats", variants: { arrange: "grid" } }],
  collection: [{ c: "List", variants: { lead: "thumb", overflow: "all" } }],
} as const satisfies HomeSlots;
const action =
  "Include a primary Button only for a task that belongs to this screen, such as starting a new watering log. Never pin a shortcut to one record or a peer tab.";
export const meta = createMeta(
  "home",
  "What matters now",
  {
    focus: "Hero List|Checklist|Timeline Stats? Button?",
    feed: "Hero List Card? Button?",
    board: "Hero Stats List Button?",
  },
  {
    focus: [action],
    feed: [
      "Use the screen title to name the collection. The Hero orients the person without repeating that title or a List row. For the plant sample, use My plants and a Hero about regular care, with a short subtitle such as Tap a plant to see its schedule.",
      "Show each supplied record once in the List, with its real schedule and a link to its detail. Omit the Card when the supplied records do not contain a separate story. Do not invent urgency, due dates or completion.",
      action,
    ],
    board: [
      "Use Stats for counts you can derive from the supplied records. Use Hero for the purpose of the board and how to open a record, not another count. In the List, show each record's actual distinguishing detail and link to that record. A schedule is not a deadline, a last-done time or an alert.",
      action,
    ],
  },
) satisfies ArchetypeMeta;
export const defaults = meta.defaults;
export const probes = composeProbes(meta);
