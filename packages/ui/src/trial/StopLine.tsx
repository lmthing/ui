import { z } from "zod";
import { routePoints, type Meta, type Props } from "../catalog";
import { KitText } from "../kit";

/** A stop's name with its note on the same line (trial parts T6b): `Route`'s stop point. It sends nothing. */
export const meta = {
  id: "StopLine",
  group: "content",
  region: "body",
  weight: 1,
  tier: "phone",
  realPath: "One stop of a route saved on the device.",
  parts: ["root", "label"],
  states: ["filled"],
  fills: { component: "Route", point: "stop", events: [] },
} as const satisfies Omit<Meta, "purpose" | "pick"> & { fills: object };

export const props = routePoints.points.stop.props;

export const examples = [
  { item: "r1", label: "Home", meta: "8:00", position: "start" },
  { item: "r2", label: "Riverside park", position: "end" },
] satisfies z.input<typeof props>[];

export function StopLine({ label, meta: note, position }: Props<typeof props, Meta>) {
  return (
    <KitText role="body" part="label" emphasis={position === "middle" ? undefined : "strong"}>
      {note ? `${label} · ${note}` : label}
    </KitText>
  );
}
