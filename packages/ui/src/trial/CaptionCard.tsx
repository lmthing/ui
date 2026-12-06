import { z } from "zod";
import { swipeStackPoints, type Meta, type Props } from "../catalog";
import { KitCard, KitContent, KitPhoto, KitText } from "../kit";

/** A card face with the title over a tall photo (trial parts T6b): `SwipeStack`'s card point. It sends nothing. */
export const meta = {
  id: "CaptionCard",
  group: "content",
  region: "body",
  weight: 2,
  tier: "phone",
  realPath: "One record of a stack being sorted on the device.",
  parts: ["root", "title", "photo"],
  states: ["filled"],
  fills: { component: "SwipeStack", point: "card", events: [] },
} as const satisfies Omit<Meta, "purpose" | "pick"> & { fills: object };

export const props = swipeStackPoints.points.card.props;

export const examples = [
  { item: "r1", title: "Clover", photo: "lib:dogs", meta: "Loves the river loop" },
  { item: "r1", title: "Pip" },
] satisfies z.input<typeof props>[];

export function CaptionCard({ title, photo, meta: note }: Props<typeof props, Meta>) {
  return (
    <KitCard style="plain" part="title" padded>
      <KitContent>
        <KitText role="title" part={null}>
          {title}
        </KitText>
        {photo && <KitPhoto photo={photo} shape="tall" part="photo" label={title} />}
        {note && (
          <KitText role="caption" tone="muted" part={null}>
            {note}
          </KitText>
        )}
      </KitContent>
    </KitCard>
  );
}
