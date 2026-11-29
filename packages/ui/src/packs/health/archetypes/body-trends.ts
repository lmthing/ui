import type { ArchetypeMeta } from "../../../catalog";

export const body_trends = {
  id: "body_trends",
  job: "How my body is changing",
  defaultLayout: "measure",
  layouts: {
    measure: {
      writeHints: [
        "Keep both Measurements and Stats with an empty cast: use the neutral Measurements default and an empty tiles array. Do not copy the sample weight observations as real data.",
      ],
      recipe: [
        { allow: ["Measurements"], required: true },
        { allow: ["Stats"], required: true },
      ],
      defaults: [
        { id: "m1", c: "Measurements" },
        { id: "s1", c: "Stats" },
      ],
    },
    summary: {
      recipe: [
        { allow: ["Segmented"], required: true },
        { allow: ["Bars"], required: true },
        { allow: ["Stats"], required: true },
      ],
      defaults: [
        { id: "s1", c: "Segmented" },
        { id: "b1", c: "Bars" },
        { id: "s2", c: "Stats" },
      ],
    },
    add: {
      recipe: [
        { allow: ["Field"], required: true, variant: "number" },
        { allow: ["Field"], required: true, variant: "date" },
        { allow: ["Button"], required: true },
      ],
      defaults: [
        { id: "f1", c: "Field", kind: "number" },
        { id: "f2", c: "Field", kind: "date" },
        { id: "b1", c: "Button" },
      ],
    },
  },
} as const satisfies ArchetypeMeta;
