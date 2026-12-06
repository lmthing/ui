import { z } from "zod";
import { collectionPoints, type Meta, type Props } from "../catalog";
import { KitAction } from "../kit";

/** The arrows pager (trial parts T6): `paging: arrows` built by hand as an extension at a collection's pager point. */
export const meta = {
  id: "ArrowsPager",
  group: "structure",
  region: "body",
  weight: 1,
  tier: "phone",
  realPath: "Pages through the records the list above already shows.",
  parts: ["root"],
  states: ["filled"],
  fills: { component: "collection", point: "pager", events: ["previous", "next"] },
} as const satisfies Omit<Meta, "purpose" | "pick"> & { fills: object };

export const props = collectionPoints.points.pager.props;

export const examples = [
  { direction: "previous", label: "Previous" },
  { direction: "next", label: "Next" },
] satisfies z.input<typeof props>[];

const arrows = { __proto__: null, previous: "chevron_left", next: "chevron_right" } as const;

/** One page button: its word with its direction's arrow (after "Next", before "Previous"), as `pageButton` draws. */
export function ArrowsPager({ direction, label }: Props<typeof props, Meta>) {
  return (
    <KitAction
      label={label}
      icon={arrows[direction]}
      iconAfter={direction === "next"}
      kind="quiet"
      part="root"
      full={false}
    />
  );
}
