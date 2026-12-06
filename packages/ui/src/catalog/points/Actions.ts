import { z } from "zod";
import { icon, screenId, text } from "../props";
import { itemsHost, pointFields, pointItem as item } from "./host";
import type { PointTable } from "./point";

/** `Actions`' point (trial parts T6b): `tile` draws one shortcut. Its one event is the shortcut's own press. */
export const actionsPoints = {
  component: "Actions",
  points: {
    tile: {
      scope: "Actions",
      props: z.strictObject({ item, icon, label: text(16), goto: screenId }),
      events: { press: { part: "root", action: "press", item: true } },
      samples: [
        { item: "r1", icon: "drop", label: "Water", goto: "water" },
        { item: "r2", icon: "calendar", label: "Schedule", goto: "schedule" },
      ],
      host: (sample) =>
        itemsHost(
          "items",
          sample,
          pointFields(sample, ["icon", "label", "goto"]),
          (at) => ({ icon: "leaf", label: `Shortcut ${at + 1}`, goto: `shortcut_${at + 1}` }),
          {},
          2,
        ),
    },
  },
} as const satisfies PointTable;
