import { z } from "zod";
import { text } from "../props";
import { itemsHost, pointFields, pointItem as item } from "./host";
import type { PointTable } from "./point";

/**
 * `PassCard`'s point (trial parts T6b): `row` draws one fact of the pass (a label and a value). It sends nothing;
 * the member id, the code and their toggles stay the component's, never given to an extension. Facts show only in
 * full detail, so the point applies only then.
 */
export const passCardPoints = {
  component: "PassCard",
  points: {
    row: {
      scope: "PassCard",
      props: z.strictObject({ item, label: text(16), value: text(24) }),
      events: {},
      applies: { prop: "detail", values: ["full"], unset: true },
      samples: [
        { item: "r1", label: "Level", value: "Seedling" },
        { item: "r2", label: "Home nursery", value: "West Greenhouse" },
      ],
      host: (sample) =>
        itemsHost(
          "facts",
          sample,
          pointFields(sample, ["label", "value"]),
          (at) => ({ label: `Fact ${at + 1}`, value: "Set" }),
          {
            issuer: "Ledge Plant Club",
            title: "Grower membership",
            code: "DEMO:LEDGE-MEMBER",
          },
        ),
    },
  },
} as const satisfies PointTable;
