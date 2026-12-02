import { expect, it } from "vitest";
import { components, flowBlueprints, flowSlots, type Definition } from "@lmthing/ui/catalog";
import { flowFixtures, framesFor, previewScreen } from "../../../apps/gallery/fixtures/flow-blueprints";

it.each(flowBlueprints.list)(
  "builds valid kit props for every $id step, state and alternative",
  (blueprint) => {
    const fixture = flowFixtures[blueprint.id];
    const frames = framesFor(blueprint);
    const ids = frames.map(({ id }) => id);
    for (const option of ["", ...Object.keys(fixture.options ?? {})]) {
      const steps = fixture.steps(fixture.data, option);
      expect(Object.keys(steps).sort()).toEqual(Object.keys(blueprint.steps).sort());
      for (const { id, state, screen } of frames) {
        const sample = state ? fixture.states(fixture.data, option)[state] : steps[id]!;
        if (sample.handoff) expect(ids).toContain(sample.handoff);
        const selection = flowSlots.flatMap((slot) =>
          (screen.slots[slot] ?? []).slice(1).map((_, i) => ({ [slot]: i + 1 })),
        );
        for (const choices of [{}, ...selection]) {
          const preview = previewScreen(id, screen, sample, fixture.data, choices, !state);
          for (const { id: slot, c, ...props } of preview.components) {
            const parsed = (components as Record<string, Definition>)[c]!.props.safeParse(props);
            expect(parsed.error?.message ?? "", `${id}/${slot}/${c}`).toBe("");
            if (props.goto) expect(ids).toContain(props.goto);
            for (const row of (props.rows ?? props.items ?? []) as { goto?: string }[])
              if (row.goto) expect([...ids, "back"]).toContain(row.goto);
          }
        }
      }
    }
  },
);

it.each(["assign", "reassign"])("changing %s layout does not dispatch or transfer", (id) => {
  const fixture = flowFixtures.assign_work_order;
  const screen = previewScreen(
    id,
    flowBlueprints.get("assign_work_order")!.steps[id]!,
    fixture.steps(fixture.data, "")[id]!,
    fixture.data,
    {},
    true,
  );
  expect(
    fixture.resolveLink?.({ screen, data: fixture.data, address: "", option: "", get: () => 1 }),
  ).toBeUndefined();
});

it.each(["assign", "reassign"])("%s row presses select before the separate commit", (id) => {
  const fixture = flowFixtures.assign_work_order;
  const screen = previewScreen(
    id,
    flowBlueprints.get("assign_work_order")!.steps[id]!,
    fixture.steps(fixture.data, "")[id]!,
    fixture.data,
    { collection: 1 },
    true,
  );
  const selected = fixture.resolveLink!({
    screen,
    data: fixture.data,
    address: id + "/collection/r2",
    goto: id,
    option: "",
    get: () => undefined,
  });
  expect(selected?.data).toMatchObject({
    candidate: "Sam Rivera",
    saved_owner: fixture.data.saved_owner,
    technician: fixture.data.technician,
  });
  const committed = fixture.resolveLink!({
    screen,
    data: selected!.data!,
    address: id + "/actions/root",
    goto: id === "assign" ? "dispatched" : "transferred",
    option: "",
    get: () => undefined,
  });
  expect(committed?.data).toMatchObject({ technician: "Sam Rivera", saved_owner: "Sam Rivera" });
});
