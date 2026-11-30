import { placeholderTitle, wordsFor, type ArchetypeMeta } from "../../../catalog";

export const food = {
  id: "food",
  job: "What I ate",
  defaultLayout: "day",
  layouts: {
    day: {
      recipe: [
        { allow: ["Progress"], required: true },
        { allow: ["FoodLog"], required: true },
      ],
      defaults: [
        { id: "p1", c: "Progress" },
        { id: "f1", c: "FoodLog" },
      ],
    },
    item: {
      writeHints: ['Use List style "expand" and give every row a body.'],
      recipe: [
        { allow: ["NutritionFacts"], required: true },
        { allow: ["List"], required: true, variant: "expand" },
        { allow: ["Button"], required: true },
      ],
      defaults: [
        { id: "n1", c: "NutritionFacts" },
        {
          id: "l1",
          c: "List",
          style: "expand",
          rows: [{ title: placeholderTitle(0), body: wordsFor().placeholderDetail }],
        },
        { id: "b1", c: "Button" },
      ],
    },
    add: {
      writeHints: [
        "Use one List without a style or numbered lead, using simple food rows. Omit or null photo and body; me is false or null.",
      ],
      recipe: [
        { allow: ["Search"], required: true },
        { allow: ["List"], required: true },
        { allow: ["Button"], required: true },
      ],
      defaults: [
        { id: "s1", c: "Search" },
        { id: "l1", c: "List" },
        { id: "b1", c: "Button" },
      ],
    },
  },
} as const satisfies ArchetypeMeta;
