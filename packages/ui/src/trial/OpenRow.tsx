import { z } from "zod";
import { listPoints, type Meta, type Props } from "../catalog";
import { KitContent, KitRow, KitSwitch, KitText, useKitState } from "../kit";

/**
 * A row that opens in place (trial parts T6): an extension at `List`'s row point. A tap on the row opens its
 * record (the row's own press); "Show more" unfolds the row's details, state held inside the row.
 */
export const meta = {
  id: "OpenRow",
  group: "content",
  region: "body",
  weight: 2,
  tier: "phone",
  realPath: "One record of the list's query, with its longer text folded away.",
  parts: ["root", "title"],
  states: ["filled"],
  fills: { component: "List", point: "row", events: ["press"] },
} as const satisfies Omit<Meta, "purpose" | "pick"> & { fills: object };

export const props = listPoints.points.row.props;

export const examples = [
  { item: "r1", title: "Fern", meta: "Bathroom", body: "Likes indirect light and damp soil.", goto: "fern" },
  { item: "r2", title: "Basil", meta: "Kitchen", fact: "Water every two days" },
] satisfies z.input<typeof props>[];

export function OpenRow({ item, title, meta: line, fact, body, goto }: Props<typeof props, Meta>) {
  const [open, toggle] = useKitState(false);
  const more = body ?? fact ?? line;
  return (
    <KitContent>
      <KitRow item={item} goto={goto} label={title}>
        <KitText role="body" part="title" breakLongWords>
          {title}
        </KitText>
      </KitRow>
      {more && (
        <KitSwitch local={toggle} label={title} selected={open}>
          <KitText role="caption" tone="accent" part={null}>
            {open ? "Show less" : "Show more"}
          </KitText>
        </KitSwitch>
      )}
      {open && (
        <KitContent inset="md">
          {line && (
            <KitText role="caption" tone="muted" part={null}>
              {line}
            </KitText>
          )}
          {fact && (
            <KitText role="caption" tone="muted" part={null}>
              {fact}
            </KitText>
          )}
          {body && (
            <KitText role="body" tone="muted" part={null}>
              {body}
            </KitText>
          )}
        </KitContent>
      )}
    </KitContent>
  );
}
