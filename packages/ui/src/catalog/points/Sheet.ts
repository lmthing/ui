import { z } from "zod";
import { icon, screenId, text } from "../props";
import { itemsHost, pointFields, pointItem as item } from "./host";
import type { PointTable } from "./point";

/**
 * `Sheet`'s point (trial parts T6b): `row` draws one row of a sheet and what it does there (`does`: a picker's
 * option is chosen, a menu's item pressed, a detail's fact only read). Its events are the row's own: `choose`
 * (root select) for a picker option, `press` (root press) for a menu item. The overlay, its title, close and
 * action stay the host's.
 */
export const sheetPoints = {
  component: "Sheet",
  points: {
    row: {
      scope: "Sheet",
      props: z.strictObject({
        item,
        label: text(28),
        meta: text(36).optional(),
        value: text(28).optional(),
        icon: icon.optional(),
        tone: z.enum(["neutral", "bad"]).optional(),
        goto: screenId.optional(),
        does: z.enum(["select", "press", "read"]),
        chosen: z.boolean().optional(),
      }),
      events: {
        choose: { part: "root", action: "select", item: true, when: { prop: "does", equals: "select" } },
        press: { part: "root", action: "press", item: true, when: { prop: "does", equals: "press" } },
      },
      samples: [
        { item: "r1", label: "Rename", icon: "edit", does: "press" },
        { item: "r2", label: "Kitchen", does: "select", chosen: true },
        { item: "r3", label: "Opens", value: "09:00", does: "read" },
      ],
      host: (sample) => {
        const style = sample.does === "select" ? "picker" : sample.does === "press" ? "menu" : "detail";
        const index = Number(String(sample.item).slice(1));
        return itemsHost(
          "items",
          sample,
          {
            ...pointFields(sample, ["label", "meta", "value", "icon", "tone", "goto"]),
            ...(style === "detail" && { value: sample.value ?? "Set" }),
          },
          (at) => ({ label: `Row ${at + 1}`, value: "Set" }),
          { style, title: "Plant", ...(sample.chosen === true && { at: index - 1 }) },
          style === "picker" ? 6 : 2,
        );
      },
    },
  },
} as const satisfies PointTable;
