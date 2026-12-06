import { z } from "zod";
import { calendarPoints, type Meta, type Props } from "../catalog";
import { KitAction, KitRow } from "../kit";

/**
 * A day as a round button, filled when chosen (trial parts T6b): an extension at `Calendar`'s cell point. A tap
 * is the day's own choose.
 */
export const meta = {
  id: "DotDay",
  group: "content",
  region: "body",
  weight: 1,
  tier: "phone",
  realPath: "A date with activity from the on-device database.",
  parts: ["root"],
  states: ["filled"],
  fills: { component: "Calendar", point: "cell", events: ["choose"] },
} as const satisfies Omit<Meta, "purpose" | "pick"> & { fills: object };

export const props = calendarPoints.points.cell.props;

export const examples = [
  { item: "r12", day: 12, label: "12", name: "June 12", selected: true, mark: "good" },
  { item: "r3", day: 3, label: "3", name: "June 3", selected: false },
] satisfies z.input<typeof props>[];

export function DotDay({ item, label, name, selected, mark }: Props<typeof props, Meta>) {
  return (
    <KitRow item={item} part={null} label={name} inset="none">
      <KitAction
        part="root"
        action="select"
        label={label}
        a11y={name}
        kind={selected ? "primary" : mark && mark !== "neutral" ? "secondary" : "quiet"}
        full={false}
      />
    </KitRow>
  );
}
