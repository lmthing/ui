import { z } from "zod";
import { choicePoints, type Meta, type Props } from "../catalog";
import { KitAction, KitRow } from "../kit";

/**
 * An option as one full-width button (trial parts T6b): an extension at `Choice`'s option point. A tap is the
 * option's own choose (a single choice) or tick (a multiple one); a chosen option is filled and ticked.
 */
export const meta = {
  id: "CardOption",
  group: "content",
  region: "body",
  weight: 2,
  tier: "phone",
  realPath: "One choice stored on the device.",
  parts: ["root"],
  states: ["filled"],
  fills: { component: "Choice", point: "option", events: ["choose", "tick"] },
} as const satisfies Omit<Meta, "purpose" | "pick"> & { fills: object };

export const props = choicePoints.points.option.props;

export const examples = [
  { item: "r1", title: "Morning walk", sub: "8 to 9 am", on: true, mode: "single" },
  { item: "r2", title: "Extra treats", on: false, mode: "multi" },
] satisfies z.input<typeof props>[];

export function CardOption({ item, title, value, on, mode }: Props<typeof props, Meta>) {
  return (
    <KitRow item={item} part={null} label={title}>
      <KitAction
        part="root"
        action={mode === "single" ? "select" : "toggle"}
        label={value ? `${title} · ${value}` : title}
        icon={on ? "circle_check" : undefined}
        kind={on ? "secondary" : "quiet"}
        align="start"
        full
      />
    </KitRow>
  );
}
