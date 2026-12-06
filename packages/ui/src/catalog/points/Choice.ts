import { z } from "zod";
import { icon, text } from "../props";
import { itemsHost, pointFields, pointItem as item } from "./host";
import type { PointTable } from "./point";

/**
 * `Choice`'s point (trial parts T6b): `option` draws one option and whether it is chosen (`on`). Its events are
 * the option's own: `choose` (the root select) in a single choice, `tick` (the root toggle) in a multiple one.
 */
export const choicePoints = {
  component: "Choice",
  points: {
    option: {
      scope: "Choice",
      props: z.strictObject({
        item,
        title: text(28),
        sub: text(80).optional(),
        icon: icon.optional(),
        value: text(16).optional(),
        badge: text(12).optional(),
        on: z.boolean(),
        mode: z.enum(["single", "multi"]),
      }),
      events: {
        choose: { part: "root", action: "select", item: true, when: { prop: "mode", equals: "single" } },
        tick: { part: "root", action: "toggle", item: true, when: { prop: "mode", equals: "multi" } },
      },
      samples: [
        { item: "r1", title: "Morning walk", sub: "8 to 9 am", icon: "sun", on: true, mode: "single" },
        { item: "r2", title: "Extra treats", value: "€2", on: false, mode: "multi" },
      ],
      host: (sample) =>
        itemsHost(
          "options",
          sample,
          { ...pointFields(sample, ["title", "sub", "icon", "value", "badge"]), on: sample.on },
          (at) => ({ title: `Option ${at + 1}` }),
          { multi: sample.mode === "multi" },
          2,
        ),
    },
  },
} as const satisfies PointTable;
