import { expect, it } from "vitest";
import { archetypes, components, composeFormat, createRegistry, scoreComposition } from "@lmthing/ui/catalog";

it("forces recipe-scoped component ids and required instance ids", () => {
  const format = composeFormat(archetypes.chat.meta, "thread", components);
  const branches = format.json_schema.schema.properties?.components?.items?.anyOf!;
  expect(branches.map((branch) => branch.properties?.c?.const)).toEqual(["Bubbles", "Composer"]);
  expect(branches.every((branch) => branch.required?.includes("id"))).toBe(true);
  expect(format.json_schema.schema.additionalProperties).toBe(false);
});

it.each([
  ["profile", "me", "Profile", ["avatar", "pet", "plant"]],
  ["plans", "plans", "Hero", ["hero", "cover", "onboarding"]],
] as const)(
  "emits typed photo union branches for %s/%s without widening the catalog",
  (id, layout, c, kinds) => {
    const format = composeFormat(archetypes[id].meta, layout, components);
    const branches = format.json_schema.schema.properties?.components?.items?.anyOf!;
    const photo = branches.find((branch) => branch.properties?.c?.const === c)?.properties?.photo;
    expect(photo?.anyOf?.map((branch) => branch.type)).toEqual(["string", "object", "null"]);
    expect(photo?.anyOf?.[0]).toEqual({
      type: "string",
      pattern: "^(lib:[a-z][a-z0-9_]*|local:[1-9][0-9]*)$",
    });
    expect(photo?.anyOf?.[1]).toEqual({
      type: "object",
      properties: {
        kind: { type: "string", enum: kinds },
        subject: { type: "string", minLength: 2, maxLength: 80 },
      },
      required: ["kind", "subject"],
      additionalProperties: false,
    });
    expect(branches.map((branch) => branch.properties?.c?.const)).toEqual([
      ...new Set(archetypes[id].meta.layouts[layout]!.slots.flatMap((slot) => slot.allow)),
    ]);
  },
);

it("keeps the bar label limit and legacy ring label capacity in generic progress slots", () => {
  const meta = {
    id: "goals",
    purpose: "Show a target",
    layouts: { overview: { slots: [{ id: "target", allow: ["Progress"], min: 1, max: 1 }] } },
    defaults: { overview: [{ c: "Progress" }] },
  };
  const format = composeFormat(meta, "overview", components).json_schema.schema;
  const [bars, ring] = format.properties?.components?.items?.anyOf ?? [];
  expect(bars?.properties?.style).toEqual({
    anyOf: [{ type: "string", enum: ["bars"] }, { type: "null" }],
  });
  expect(ring?.properties?.style).toMatchObject({ enum: ["ring"] });
  expect(ring?.properties?.bars).toMatchObject({ minItems: 1, maxItems: 1 });
  expect(bars?.properties?.bars?.items?.properties?.label?.maxLength).toBe(20);
  expect(ring?.properties?.bars?.items?.properties?.label?.maxLength).toBe(24);
  for (const branch of [bars, ring]) {
    expect(branch?.properties?.c?.const).toBe("Progress");
    expect(branch?.required).toContain("id");
  }
});

it("validates strict optional nulls and still rejects cross-field violations", () => {
  const meta = archetypes.chat.meta,
    screen = createRegistry().defaultLines("chat", "thread", { things: [], items: [] });
  const strict = {
    ...screen,
    title: null,
    components: screen.components.map((entry) => ({
      ...entry,
      ...(entry.c === "Composer" ? { replyingTo: null } : {}),
    })),
  };
  const result = scoreComposition(JSON.stringify(strict), meta, "thread", components);
  expect(result.issues).toEqual([]);
  expect(result.screen).not.toHaveProperty("title");
  expect(result.screen?.components[1]).not.toHaveProperty("replyingTo");
});

it.each(["Header", "TabBar"] as const)("rejects host-only %s in a Writer reply", (c) => {
  const meta = archetypes.chat.meta;
  const screen = createRegistry().defaultLines("chat", "thread", { things: [], items: [] });
  screen.components.unshift({ id: "chrome", c, ...components[c].examples[0] });
  expect(scoreComposition(JSON.stringify(screen), meta, "thread", components).issues).toEqual([
    `${c} is code-owned, not writable`,
  ]);
});

it("rejects a Writer reply that takes the shell part namespace", () => {
  const meta = archetypes.chat.meta;
  const screen = createRegistry().defaultLines("chat", "thread", { things: [], items: [] });
  screen.components[0]!.id = "shell";
  expect(scoreComposition(JSON.stringify(screen), meta, "thread", components).issues).toEqual([
    "S.duplicate_id: Component id shell is reserved for screen chrome",
  ]);
});
