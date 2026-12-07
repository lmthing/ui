import { expect, it } from "vitest";
import { bindProps, components, packModels, sampleRecords, type ComponentUse } from "@lmthing/ui/catalog";
import { createAgentAccess, createScreenController } from "@lmthing/ui/kit";
import { modelToday } from "./model-today";

it("can edit one logged set without changing the other exercise or sets", () => {
  const model = packModels.health;
  const uses: readonly ComponentUse[] = model.uses;
  const use = uses.find(({ component }) => component === "Workout")!;
  const input = bindProps(model, sampleRecords(model, modelToday), use);
  const screen = { id: "home", components: [{ ...input, id: "w1", c: "Workout", state: "filled" as const }] };
  const runtime = createScreenController({ screen, defs: components, now: () => 1000 });
  const agent = createAgentAccess({ defs: components, store: runtime.store, current: () => screen, runtime });
  try {
    expect(agent.act({ address: "w1/r2/weight_2", action: "set", value: 22.5 }).ok).toBe(true);
    expect(agent.act({ address: "w1/r2/reps_2", action: "set", value: 11 }).ok).toBe(true);
    expect(runtime.press("home/w1/r2/done_2").ok).toBe(true);
    expect(runtime.snapshotScreen().components[0]).toMatchObject({
      exercises: [
        {
          name: "Bench press",
          sets: [
            { weight: 40, reps: 8, done: true },
            { weight: 40, reps: 8, done: false },
          ],
        },
        {
          name: "Dumbbell row",
          sets: [
            { weight: 20, reps: 10, done: false },
            { weight: 22.5, reps: 11, done: true },
          ],
        },
      ],
    });
  } finally {
    runtime.dispose();
  }
});
