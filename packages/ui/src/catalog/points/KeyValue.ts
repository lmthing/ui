import { z } from "zod";
import { icon, screenId, text } from "../props";
import { itemsHost, pointFields, pointItem as item } from "./host";
import type { PointTable } from "./point";

const tone = z.enum(["neutral", "good", "warn", "bad"]);
const mark = z.enum(["none", "highlight", "muted"]);

/**
 * `KeyValue`'s point (trial parts T6b): `row` draws one label and value pair. Its one event is the value's own
 * press, offered when the pair links to a screen. Masked pairs are never given to an extension: their value stays
 * behind the component's own reveal and copy parts, so the point applies only when `masked` is not set.
 */
export const keyValuePoints = {
  component: "KeyValue",
  points: {
    row: {
      scope: "KeyValue",
      props: z.strictObject({
        item,
        label: text(20),
        value: text(100),
        icon: icon.optional(),
        tone: tone.optional(),
        mark: mark.optional(),
        status: z.boolean().optional(),
        goto: screenId.optional(),
      }),
      events: { press: { part: "value", action: "press", item: true, when: { prop: "goto" } } },
      applies: { prop: "masked", values: [false], unset: true },
      samples: [
        { item: "r1", label: "Room", value: "Bathroom", icon: "home" },
        { item: "r2", label: "Plant health", value: "Healthy", tone: "good", status: true },
        { item: "r3", label: "Care guide", value: "Open the guide", goto: "care_guide" },
      ],
      host: (sample) =>
        itemsHost(
          "pairs",
          sample,
          pointFields(sample, ["label", "value", "icon", "tone", "mark", "status", "goto"]),
          (at) => ({ label: `Fact ${at + 1}`, value: "Set" }),
        ),
    },
  },
} as const satisfies PointTable;
