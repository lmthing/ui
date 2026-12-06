import { z } from "zod";
import { filterBarPoints, type Meta, type Props } from "../catalog";
import { KitAction, KitContent, KitGrid, KitRow, KitText } from "../kit";

/**
 * A filter's options laid out as pills (trial parts T6b): an extension at `FilterBar`'s filter point. A tap on a
 * pill is the filter's own pick with that option; the option set now is filled.
 */
export const meta = {
  id: "PillFilter",
  group: "content",
  region: "body",
  weight: 1,
  tier: "phone",
  realPath: "One filter of a query built on the device.",
  parts: ["root", "label"],
  states: ["filled"],
  fills: { component: "FilterBar", point: "filter", events: ["pick"] },
} as const satisfies Omit<Meta, "purpose" | "pick"> & { fills: object };

export const props = filterBarPoints.points.filter.props;

export const examples = [
  { item: "r1", label: "Room", options: ["Kitchen", "Bathroom", "Bedroom"], value: "Kitchen" },
  { item: "r2", label: "Light", options: ["Bright", "Shade"] },
] satisfies z.input<typeof props>[];

export function PillFilter({ item, label, options, value }: Props<typeof props, Meta>) {
  return (
    <KitRow item={item} part={null} label={label}>
      <KitContent>
        <KitText role="caption" tone="muted" part="label">
          {label}
        </KitText>
        <KitGrid columns={3}>
          {options.map((option) => (
            <KitAction
              key={option}
              part="root"
              action="select"
              value={option}
              label={option}
              kind={option === value ? "secondary" : "quiet"}
              full={false}
            />
          ))}
        </KitGrid>
      </KitContent>
    </KitRow>
  );
}
