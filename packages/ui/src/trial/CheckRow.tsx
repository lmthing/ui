import { z } from "zod";
import { checklistPoints, type Meta, type Props } from "../catalog";
import { KitAction, KitContent, KitRow, KitText } from "../kit";

/**
 * A task row with its tick at the end (trial parts T6b): an extension at `Checklist`'s row point. The tick is the
 * check's own `check`, so the host keeps the live value; a done task reads muted.
 */
export const meta = {
  id: "CheckRow",
  group: "content",
  region: "body",
  weight: 2,
  tier: "phone",
  realPath: "One task's completion flag stored in the on-device database.",
  parts: ["root", "text", "check"],
  states: ["filled"],
  fills: { component: "Checklist", point: "row", events: ["check"] },
} as const satisfies Omit<Meta, "purpose" | "pick"> & { fills: object };

export const props = checklistPoints.points.row.props;

export const examples = [
  { item: "r1", text: "Water the fern", done: false, meta: "Bathroom" },
  { item: "r2", text: "Pack a water bowl", done: true },
] satisfies z.input<typeof props>[];

export function CheckRow({ item, text, done, meta: line, mark }: Props<typeof props, Meta>) {
  return (
    <KitRow
      item={item}
      label={text}
      mark={mark}
      trailing={
        <KitAction
          part="check"
          action="check"
          value={!done}
          icon={done ? "circle_check" : "square"}
          kind="quiet"
          a11y={text}
        />
      }
    >
      <KitContent>
        <KitText role="body" part="text" tone={done ? "muted" : "text"} breakLongWords>
          {text}
        </KitText>
        {line && (
          <KitText role="caption" tone="muted" part={null}>
            {line}
          </KitText>
        )}
      </KitContent>
    </KitRow>
  );
}
