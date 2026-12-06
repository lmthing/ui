import { z } from "zod";
import { keyValuePoints, type Meta, type Props } from "../catalog";
import { KitContent, KitRow, KitText } from "../kit";

/**
 * A fact with its label above its value (trial parts T6b): an extension at `KeyValue`'s row point, the most used
 * core component. A linked value is the value's own press; a status value is drawn strong in its tone.
 */
export const meta = {
  id: "StackedFact",
  group: "content",
  region: "body",
  weight: 1,
  tier: "phone",
  realPath: "One field of one record in the on-device database.",
  parts: ["root", "label", "value"],
  states: ["filled"],
  fills: { component: "KeyValue", point: "row", events: ["press"] },
} as const satisfies Omit<Meta, "purpose" | "pick"> & { fills: object };

export const props = keyValuePoints.points.row.props;

export const examples = [
  { item: "r1", label: "Room", value: "Bathroom", icon: "home" },
  { item: "r3", label: "Care guide", value: "Open the guide", goto: "care_guide" },
] satisfies z.input<typeof props>[];

export function StackedFact({ item, label, value, tone, status, goto }: Props<typeof props, Meta>) {
  return (
    <KitRow item={item} label={label}>
      <KitContent>
        <KitText role="caption" tone="muted" part="label" breakLongWords>
          {label}
        </KitText>
        <KitText
          role="heading"
          part="value"
          goto={goto}
          tone={status && tone && tone !== "neutral" ? tone : goto ? "accent" : "text"}
          breakLongWords
        >
          {value}
        </KitText>
      </KitContent>
    </KitRow>
  );
}
