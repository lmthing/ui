import type { ArchetypeMeta, ComposeProbe } from "../../../catalog";

export const members = {
  id: "members",
  job: "Find, follow or invite community members",
  defaultLayout: "list",
  layouts: {
    list: {
      recipe: [
        { allow: ["Search"], required: true },
        { allow: ["People"], required: true },
      ],
      defaults: [
        { id: "s1", c: "Search" },
        { id: "p1", c: "People" },
      ],
    },
    member: {
      recipe: [
        { allow: ["Profile"], required: true },
        { allow: ["Stats"], required: true },
        { allow: ["Button"], required: true },
        { allow: ["Feed"], required: true },
      ],
      defaults: [
        { id: "p1", c: "Profile" },
        { id: "s1", c: "Stats", arrange: "rows" },
        { id: "b1", c: "Button" },
        { id: "f1", c: "Feed" },
      ],
    },
    invite: {
      recipe: [
        { allow: ["Invite"], required: true },
        { allow: ["People"], required: true },
      ],
      defaults: [
        { id: "i1", c: "Invite" },
        { id: "p1", c: "People" },
      ],
    },
  },
} as const satisfies ArchetypeMeta;

export const probes = [
  {
    kind: "compose",
    archetype: "members",
    layout: "list",
    brief: "Members title, a search by name, and a roster with Maya and Sam and their roles.",
  },
  {
    kind: "compose",
    archetype: "members",
    layout: "member",
    brief:
      'Maya’s profile, three totals for posts, followers and following on three separate lines with each label and number beside each other (arrange "rows"), one Follow button, then Maya’s two latest shared updates.',
  },
  {
    kind: "compose",
    archetype: "members",
    layout: "invite",
    brief:
      "Title, a card to copy or share code FERN28 with a QR and six joins, then a roster of Maya and Sam.",
  },
] satisfies ComposeProbe[];
