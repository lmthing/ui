import { z } from "zod";
import { articlePoints, type Meta, type Props } from "../catalog";
import { KitText } from "../kit";

/** An inline link with an arrow after it (trial parts T6b): `Article`'s link point; a tap is the link's press. */
export const meta = {
  id: "ArrowLink",
  group: "content",
  region: "body",
  weight: 1,
  tier: "phone",
  realPath: "A link from a reading page to another screen of the app.",
  parts: ["root"],
  states: ["filled"],
  fills: { component: "Article", point: "link", events: ["press"] },
} as const satisfies Omit<Meta, "purpose" | "pick"> & { fills: object };

export const props = articlePoints.points.link.props;

export const examples = [
  { item: "r1", text: "fern care schedule", goto: "fern_schedule" },
  { item: "r2", text: "park route", goto: "park_route" },
] satisfies z.input<typeof props>[];

export function ArrowLink({ item, text, goto }: Props<typeof props, Meta>) {
  return (
    <KitText item={item} goto={goto} part="root" emphasis="strong">
      {`${text} →`}
    </KitText>
  );
}
