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
