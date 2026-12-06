import { z } from "zod";
import { progressPoints, type Meta, type Props } from "../catalog";
import { KitContent, KitMeter, KitRow, KitText } from "../kit";

/**
 * A slim goal bar with its amount under it (trial parts T6b): an extension at `Progress`' bar point. A tap on a
 * goal that opens a screen is the goal's own press.
 */
export const meta = {
  id: "MeterBar",
  group: "data",
  region: "body",
  weight: 2,
  tier: "phone",
  realPath: "An amount summed from records on the device, compared with a stored target.",
  parts: ["root"],
  states: ["filled"],
  fills: { component: "Progress", point: "bar", events: ["press"] },
} as const satisfies Omit<Meta, "purpose" | "pick"> & { fills: object };

export const props = progressPoints.points.bar.props;

export const examples = [
  { item: "r1", label: "Watered this week", amount: "3 of 5 plants", ratio: 0.6, tone: "accent" },
  { item: "r2", label: "Hours walked", amount: "22 of 20 h", ratio: 1.1, tone: "warn", goto: "hours" },
] satisfies z.input<typeof props>[];

export function MeterBar({
  item,
  label,
  amount,
  ratio,
  tone,
  over,
  deadline,
  goto,
}: Props<typeof props, Meta>) {
  const note = [over, deadline].filter(Boolean).join(" · ");
  return (
    <KitRow item={item} label={label} goto={goto} inset="none">
      <KitContent>
        <KitMeter label={label} amount={amount} ratio={ratio} tone={tone} slim />
        {note && (
          <KitText role="caption" tone="muted" part={null}>
            {note}
          </KitText>
        )}
      </KitContent>
    </KitRow>
  );
}
