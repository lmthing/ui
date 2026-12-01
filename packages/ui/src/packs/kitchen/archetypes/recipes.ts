import type { ArchetypeMeta } from "../../../catalog";

export const recipes = {
  id: "recipes",
  job: "My recipe box",
  defaultLayout: "browse",
  layouts: {
    browse: {
      deriveDataViews: true,
      writeHints: [
        'List uses style "cards", one card per recipe. Leave lead, row mark, body and me null. Photos are optional catalog references such as "lib:food".',
        'Only write row categories if the brief supplies them. Use the exact category names as chip labels; to include an "All" chip, use choose style.',
      ],
      recipe: [
        { allow: ["Search"], required: true },
        { allow: ["Chips"], required: true },
        { allow: ["List"], required: true, variant: "cards" },
      ],
      defaults: [
        { id: "s1", c: "Search" },
        { id: "c1", c: "Chips" },
        { id: "l1", c: "List", style: "cards" },
      ],
    },
  },
} as const satisfies ArchetypeMeta;
