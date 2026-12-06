import { z } from "zod";
import { barsPoints, type Meta, type Props } from "../catalog";
import { KitHeader } from "../kit";

/** A chart heading with its total on the line under the title (trial parts T6b): `Bars`' header point. */
export const meta = {
  id: "TotalHeader",
  group: "data",
  region: "body",
  weight: 1,
  tier: "phone",
  realPath: "The title and total of amounts from records in the on-device database.",
  parts: ["root", "title", "total"],
  states: ["filled"],
  fills: { component: "Bars", point: "header", events: [] },
} as const satisfies Omit<Meta, "purpose" | "pick"> & { fills: object };

export const props = barsPoints.points.header.props;

export const examples = [
  { title: "Weekly walks", status: "Busier than usual", total: "23 walks" },
  { title: "Water used" },
] satisfies z.input<typeof props>[];

export function TotalHeader({ title, status, total }: Props<typeof props, Meta>) {
  const under = [total, status].filter(Boolean).join(" · ");
  return (
    <KitHeader title={{ text: title, part: "title" }} meta={{ text: under || undefined, part: "total" }} />
  );
}
