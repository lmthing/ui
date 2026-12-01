import type { variantAxes } from "../../props";

type Axes = typeof variantAxes;
export type SlotPreference = {
  c: string;
  variants?: { readonly [Axis in keyof Axes]?: Axes[Axis]["values"][number] };
  /** Existing component-specific structure, not a new variant axis. */
  style?: string;
  source?:
    | "next_record"
    | "next_record_with_photo"
    | "current_exception"
    | "same_day_intervals"
    | "sectioned_records"
    | "photo_shelf"
    | "record_with_photo"
    | "record_history"
    | "required_action";
};

/** Keys are the existing graph slots, in reading order. Members are preferences, not a whitelist. */
export type HomeSlots = Readonly<
  Partial<Record<"summary" | "highlight", readonly SlotPreference[]>> & {
    collection: readonly SlotPreference[];
  }
>;
export type DetailSlots = Readonly<
  Record<"header" | "facts" | "related" | "actions", readonly SlotPreference[]>
>;

/** Extra data obligations for graph slots. Zod validates props, not their provenance. */
export const slotSemantics = {
  Stats: { source: "numeric_aggregates" },
  Progress: { source: "measured_goal", positiveTarget: true },
  Streak: { source: "consecutive_completion_history", dayFlags: 7 },
  Sparkline: { source: "ordered_observations", min: 3, max: 12 },
  Bars: { source: "comparable_measurements" },
  Calendar: { source: "calendar_dates", subject: "date", action: "select" },
  Gallery: {
    source: "resolved_photo_rows",
    min: 2,
    max: 6,
    recordAction: { part: "root", action: "press", requiresLink: true },
    identityPart: "caption",
  },
  Photo: { source: "resolved_record_photo", identityPart: "caption" },
} as const;
