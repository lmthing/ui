import { z } from "zod";
import { bubblesPoints, type Meta, type Props } from "../catalog";
import { KitBubble, KitText } from "../kit";

/** A message with its time under it in small text (trial parts T6b): `Bubbles`' message point. It sends nothing. */
export const meta = {
  id: "PlainMessage",
  group: "content",
  region: "body",
  weight: 1,
  tier: "people",
  realPath: "One message exchanged through a shared messaging service.",
  parts: ["root", "time"],
  states: ["filled"],
  fills: { component: "Bubbles", point: "message", events: [] },
} as const satisfies Omit<Meta, "purpose" | "pick"> & { fills: object };

export const props = bubblesPoints.points.message.props;

export const examples = [
  { item: "r1", from: "them", text: "Clover is ready at the gate.", time: "8:02", grouped: false },
  { item: "r2", from: "me", text: "On my way!", grouped: true },
] satisfies z.input<typeof props>[];

export function PlainMessage({ item, from, text, time, grouped }: Props<typeof props, Meta>) {
  return (
    <>
      <KitBubble item={item} from={from} text={text} grouped={grouped} />
      {time && (
        <KitText role="caption" tone="muted" part={null} align={from === "me" ? "end" : "start"}>
          {time}
        </KitText>
      )}
    </>
  );
}
