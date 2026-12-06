import { z } from "zod";
import { screenId, text } from "../props";
import { pointItem as item } from "./host";
import type { PointTable } from "./point";

/**
 * `Article`'s point (trial parts T6b): `link` draws one inline link of the body, inside its line of text. Its one
 * event is the link's own press. The rest of the body is the component's, parsed from its text by code.
 */
export const articlePoints = {
  component: "Article",
  points: {
    link: {
      scope: "Article",
      props: z.strictObject({ item, text: text(80), goto: screenId }),
      events: { press: { part: "root", action: "press", item: true } },
      samples: [
        { item: "r1", text: "fern care schedule", goto: "fern_schedule" },
        { item: "r2", text: "park route", goto: "park_route" },
      ],
      host: (sample) => {
        const index = Number(String(sample.item).slice(1));
        const links = Array.from({ length: index }, (_, at) =>
          at === index - 1
            ? `[${String(sample.text)}](screen:${String(sample.goto)})`
            : `[step ${at + 1}](screen:step_${at + 1})`,
        );
        return { title: "Care notes", body: `See ${links.join(" and ")} for more.` };
      },
    },
  },
} as const satisfies PointTable;
