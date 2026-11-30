import type { ArchetypeMeta } from "../../../catalog";

export const settle = {
  id: "settle",
  job: "Settle down now",
  defaultLayout: "breathe",
  layouts: {
    breathe: {
      recipe: [
        { allow: ["Breathe"], required: true },
        { allow: ["Note"], required: true },
      ],
      defaults: [
        { id: "b1", c: "Breathe" },
        { id: "n1", c: "Note" },
      ],
    },
    sounds: {
      recipe: [
        { allow: ["Soundscape"], required: true },
        { allow: ["Note"], required: true },
      ],
      defaults: [
        { id: "s1", c: "Soundscape" },
        { id: "n1", c: "Note" },
      ],
    },
  },
} as const satisfies ArchetypeMeta;
