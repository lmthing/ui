import { expect, it } from "vitest";
import { components, flowBlueprints, type Definition } from "@lmthing/ui/catalog";
import { flowFixtures, previewScreen } from "../../../apps/gallery/fixtures/flow-blueprints";

const cases = [
  ["manage_collection", "filter"],
  ["recurring_reminders", "repeat"],
] as const;

it.each(cases)("%s %s offers a researched single-choice List without replacing short choices", (id, step) => {
  const blueprint = flowBlueprints.get(id)!;
  const alternatives = blueprint.steps[step]!.slots.collection!;
  expect(alternatives.map(({ component }) => component)).toEqual(["Chips", "Choice", "List"]);
  const list = alternatives[2]!;
  expect(list.variants).toEqual({
    arrange: ["rows"],
    detail: ["full"],
    lead: ["none"],
    trail: ["none"],
  });
  expect(list.when).toMatch(/one to many items.*long labels.*selects one/);
  expect(
    list.refs.every((ref) => !["Apple HIG", "Material 3"].includes(blueprint.references[ref]!.app)),
  ).toBe(true);
  const variants = Object.fromEntries(
    Object.entries(list.variants).map(([axis, values]) => [axis, values[0]]),
  );
  for (const count of [1, 6]) {
    const rows = Array.from({ length: count }, () => ({
      title: "Plants beside office windows",
      goto: step,
    }));
    const parsed = components.List.props.parse({ ...variants, rows });
    expect(parsed.rows).toHaveLength(count);
    expect(parsed.rows).toMatchObject(rows.map(() => ({ root: "press" })));
  }
  expect(components.Choice.props.safeParse({ options: [{ title: "Only option" }] }).success).toBe(false);
  expect(components.Chips.props.safeParse({ items: [{ label: "Only option" }] }).success).toBe(false);
});

it.each(cases)("%s singleton gallery uses a valid pressable row and separate apply", (id, step) => {
  const fixture = flowFixtures[id];
  const example = fixture.examples!.one_item!;
  const screen = previewScreen(
    step,
    flowBlueprints.get(id)!.steps[step]!,
    fixture.steps(example.data, "")[step]!,
    example.data,
    example.choices,
    false,
  );
  for (const { id: _, c, ...props } of screen.components)
    expect((components as Record<string, Definition>)[c]!.props.safeParse(props).success).toBe(true);
  const list = screen.components.find(({ id }) => id === "collection")!;
  expect(list.c).toBe("List");
  expect(list.rows).toHaveLength(1);
  const pressed = fixture.resolveLink!({
    screen,
    data: example.data,
    address: `${step}/collection/r1/root`,
    goto: step,
    option: "",
    get: () => undefined,
  });
  expect(pressed?.inspect).toBeUndefined();
  expect(pressed?.returnTo).toBeUndefined();
  expect(pressed?.data).toMatchObject(
    id === "manage_collection"
      ? { scope: "All rooms", filter_draft: "Kitchen" }
      : { cadence: "14", interval: "14" },
  );
  const committed = fixture.resolveLink!({
    screen,
    data: pressed!.data!,
    address: `${step}/actions/root`,
    goto: step === "filter" ? "browse" : "first_date",
    option: "",
    get: () => undefined,
  });
  expect(committed?.data).toMatchObject(
    id === "manage_collection" ? { scope: "Kitchen" } : { interval: "14" },
  );
});

it.each(cases)("%s replaces the selected row and preserves it across carrier switches", (id, step) => {
  const fixture = flowFixtures[id];
  const blueprint = flowBlueprints.get(id)!.steps[step]!;
  let data = fixture.data;
  for (const row of [3, 1, 1]) {
    const screen = previewScreen(
      step,
      blueprint,
      fixture.steps(data, "")[step]!,
      data,
      { collection: 2 },
      false,
    );
    data = fixture.resolveLink!({
      screen,
      data,
      address: `${step}/collection/r${row}/root`,
      goto: step,
      option: "",
      get: () => undefined,
    })!.data!;
    const slots = fixture.steps(data, "")[step]!.slots!.collection!;
    const rows = slots.List!.rows as { badge?: string }[];
    expect(rows.filter(({ badge }) => badge === "Selected")).toHaveLength(1);
    expect(rows[row - 1]!.badge).toBe("Selected");
    expect(slots.Choice!.at).toBe(row - 1);
    expect((slots.Chips!.items as { on: boolean }[]).map(({ on }) => on)).toEqual(
      rows.map((_, index) => index === row - 1),
    );
  }
});
