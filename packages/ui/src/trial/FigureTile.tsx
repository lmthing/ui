import { z } from "zod";
import { statsPoints, type Meta, type Props } from "../catalog";
import { KitContent, KitRow, KitText } from "../kit";

/** A figure under its label (trial parts T6b): an extension at `Stats`' tile point. It sends nothing. */
export const meta = {
  id: "FigureTile",
  group: "data",
  region: "body",
  weight: 2,
  tier: "phone",
  realPath: "One aggregate over records in the on-device database.",
  parts: ["root", "label", "value"],
  states: ["filled"],
  fills: { component: "Stats", point: "tile", events: [] },
} as const satisfies Omit<Meta, "purpose" | "pick"> & { fills: object };

export const props = statsPoints.points.tile.props;

export const examples = [
  { item: "r1", label: "Watered", value: "3" },
  { item: "r2", label: "Walk time", value: "4.5", unit: "h", trend: "up" },
] satisfies z.input<typeof props>[];

export function FigureTile({ item, label, value, unit, trend }: Props<typeof props, Meta>) {
  return (
    <KitRow item={item} label={label} lineRole="number">
      <KitContent>
        <KitText role="caption" tone="muted" part="label" breakLongWords>
          {label}
        </KitText>
        <KitText role="number" numberScale="display" part="value" tabular>
          {unit ? `${value} ${unit}` : value}
        </KitText>
        {trend && (
          <KitText
            role="caption"
            tone={trend === "up" ? "good" : trend === "down" ? "bad" : "muted"}
            part={null}
          >
            {trend === "up" ? "Rising" : trend === "down" ? "Falling" : "Steady"}
          </KitText>
        )}
      </KitContent>
    </KitRow>
  );
}
