import { expect, it } from "vitest";
import {
  composeFormat,
  composePrompt,
  createRegistry,
  readScreen,
  scoreComposition,
} from "@lmthing/ui/catalog";

const cast = { things: [], items: [] };

function composition(pack: "customers" | "kitchen", id: string, layout: string) {
  const registry = createRegistry({ packs: [pack], includeDrafts: true });
  const defs = Object.fromEntries(registry.defs.map((def) => [def.meta.id, def]));
  const meta = registry.archetypes[id]!.meta;
  return { defs, meta, screen: registry.defaultLines(id, layout, cast) };
}

it.each([
  ["customers", "clients", "queue", "Segmented", "options"],
  ["kitchen", "recipes", "browse", "Chips", "items"],
] as const)("keeps binding fields out of the %s Writer contract", (pack, id, layout, control, key) => {
  const { meta, defs } = composition(pack, id, layout);
  const format = composeFormat(meta, layout, defs).json_schema.schema;
  const branch = format.properties?.components?.items?.anyOf?.find(
    ({ properties }) => properties?.c?.const === control,
  );
  expect(branch).toBeDefined();
  expect(branch?.properties).not.toHaveProperty("filter");
  expect(branch?.required).not.toContain("filter");
  const row = branch?.properties?.[key]?.items;
  expect(row?.required).toContain("label");
  expect(row?.properties).not.toHaveProperty("view");
  expect(row?.required).not.toContain("view");
  const prompt = composePrompt(meta, layout, cast, defs);
  const entry = prompt.split("\n\n").find((part) => part.startsWith(`${control}:`));
  expect(entry).toContain(`${key}:`);
  expect(entry).not.toMatch(/\b(filter\??:|view\??:)/);
});

it("binds the customer queue rather than its supporting note or an invented List", () => {
  const { defs, meta, screen } = composition("customers", "clients", "queue");
  const queue = screen.components.find(({ c }) => c === "FollowUpQueue")!;
  const control = screen.components.find(({ c }) => c === "Segmented")!;
  queue.id = "actual_queue";
  control.filter = { list: "invented", field: "category" };
  control.options = [{ label: "Due" }, { label: "All", view: { panel: "made_up" } }];
  const result = scoreComposition(JSON.stringify(screen), meta, "queue", defs);
  expect(result.issues).toEqual([]);
  const bound = result.screen?.components.find(({ c }) => c === "Segmented");
  expect(bound).not.toHaveProperty("filter");
  expect(bound?.options).toMatchObject([
    { label: "Due", view: { panel: queue.id } },
    { label: "All", view: { panel: queue.id } },
  ]);
});

it("derives matching recipe categories and All, but leaves uncategorized rows unbound", () => {
  const { defs, meta, screen } = composition("kitchen", "recipes", "browse");
  const list = screen.components.find(({ c }) => c === "List")!;
  const chips = screen.components.find(({ c }) => c === "Chips")!;
  list.id = "actual_recipes";
  list.rows = [
    { title: "Pumpkin soup", category: "Lunch" },
    { title: "Oat pancakes", category: "Breakfast" },
    { title: "Tomato salad", category: "All" },
  ];
  chips.style = "choose";
  chips.items = [{ label: "All" }, { label: "Lunch", on: true }, { label: "Breakfast" }];
  const read = () => scoreComposition(JSON.stringify(screen), meta, "browse", defs);
  const filtered = read();
  expect(filtered.issues).toEqual([]);
  expect(filtered.screen?.components.find(({ c }) => c === "Chips")).toMatchObject({
    filter: { list: "actual_recipes", field: "category" },
    items: [{ view: { match: undefined } }, { view: { match: "Lunch" } }, { view: { match: "Breakfast" } }],
  });
  const reading = readScreen(filtered.screen!, defs);
  expect(reading).toContain("Pumpkin soup");
  expect(reading).not.toContain("Oat pancakes");
  chips.items = [{ label: "All", on: true }, { label: "Lunch" }, { label: "Breakfast" }];
  const all = readScreen(read().screen!, defs);
  expect(all).toContain("Oat pancakes");
  expect(all).toContain("Tomato salad");

  list.rows = [{ title: "Pumpkin soup" }];
  const unbound = read();
  expect(unbound.issues).toEqual([]);
  const control = unbound.screen?.components.find(({ c }) => c === "Chips");
  expect(control).not.toHaveProperty("filter");
  expect(control?.items).toEqual(chips.items);
});

it("keeps explicit bindings and both old validation checks when the recipe has two possible targets", () => {
  const { defs, meta, screen } = composition("kitchen", "recipes", "browse");
  const recipe = meta.layouts.browse!;
  const ambiguous = {
    ...meta,
    layouts: {
      browse: {
        ...recipe,
        slots: recipe.slots.map((slot) => ({ ...slot, max: slot.allow.includes("List") ? 2 : slot.max })),
      },
    },
  };
  const branches = composeFormat(ambiguous, "browse", defs).json_schema.schema.properties?.components?.items
    ?.anyOf;
  const branch = branches?.find(({ properties }) => properties?.c?.const === "Chips");
  expect(branch?.required).toContain("filter");
  expect(branch?.properties?.items?.items?.required).toContain("view");
  const list = screen.components.find(({ c }) => c === "List")!;
  screen.components.push(
    { c: "Note", id: "between_lists", text: "Desserts follow." },
    { ...list, id: "desserts" },
  );
  const chips = screen.components.find(({ c }) => c === "Chips")!;
  chips.filter = { list: "desserts", field: "category" };
  chips.items = [
    { label: "Dessert", view: { match: "Dessert", empty: "No desserts" } },
    { label: "Snack", view: { match: "Snack", empty: "No snacks" } },
  ];
  const score = () => scoreComposition(JSON.stringify(screen), ambiguous, "browse", defs);
  expect(score().issues).toEqual([]);
  expect(score().screen?.components.find(({ c }) => c === "Chips")?.filter).toEqual(chips.filter);
  chips.filter = { list: "between_lists", field: "category" };
  expect(score().issues).toContain("S.data_view: Filter must name a sibling List");
  chips.filter = { list: "desserts", field: "category" };
  chips.items = [{ label: "Dessert" }, { label: "Snack", view: { match: "Snack", empty: "No snacks" } }];
  expect(score().issues).toContain("S.props: Bind every option to the same kind of data view");
});
