import type { ArchetypeMeta } from "../../../catalog";

export const wallet = {
  id: "wallet",
  job: "My money now",
  defaultLayout: "accounts",
  layouts: {
    accounts: {
      writeHints: [
        'Always write all three required components in order: Amount with emphasis "hero", AccountCard, Transactions. Keep other Amount axes and style null. An empty cast still needs separate account cards and recent entry rows; use neutral fallback content rather than omitting either required component.',
      ],
      recipe: [
        { allow: ["Amount"], required: true },
        { allow: ["AccountCard"], required: true },
        { allow: ["Transactions"], required: true },
      ],
      defaults: [
        { id: "a1", c: "Amount", emphasis: "hero" },
        { id: "a2", c: "AccountCard" },
        { id: "t1", c: "Transactions" },
      ],
    },
    goal: {
      writeHints: [
        "The Progress ring is the main savings-goal figure. Leave Amount emphasis null so the screen has at most one hero.",
      ],
      recipe: [
        { allow: ["Progress"], required: true, variant: "ring" },
        { allow: ["Amount"], required: true },
        { allow: ["Transactions"], required: true },
      ],
      defaults: [
        { id: "r1", c: "Progress", style: "ring" },
        { id: "a1", c: "Amount" },
        { id: "t1", c: "Transactions" },
      ],
    },
  },
} as const satisfies ArchetypeMeta;
