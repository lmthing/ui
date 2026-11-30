import type { ArchetypeMeta } from "../../../catalog";

export const recipes = {
  id: "recipes",
  job: "My recipe box",
  defaultLayout: "browse",
  layouts: {
    browse: {
      writeHints: [
        'List uses style "cards", one card per recipe. Leave lead, row mark, body and me null. Photos are optional catalog references such as "lib:food".',
        'Bind named categories only if the brief supplies them. Use Chips.filter pointing to the List id, field:"category", and the exact category as view.match. In choose style an All chip has view.match:null; use view.panel:null and a nonempty view.empty on every chip. With no supplied categories leave both filter and every view null.',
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
