import { expect, it } from "vitest";
import { flowBlueprints } from "@lmthing/ui/catalog";
import { flowFixtures, previewScreen } from "../../../apps/gallery/fixtures/flow-blueprints";

it("offers protocol variant ids while preserving the default entry screens", () => {
  for (const [id, option, first] of [
    ["borrow_return", "custody_only", "browse"],
    ["recurring_reminders", "view_only", "repeat"],
    ["log_entry", "update_subject", "history"],
  ] as const) {
    const blueprint = flowBlueprints.get(id)!;
    expect(blueprint.options[option]).toBeDefined();
    expect(Object.keys(blueprint.steps)[0]).toBe(first);
    expect(flowFixtures[id].options).toHaveProperty(option);
  }
});

it("reuses custody steps but never routes the custody-only receipt into a fee or damage decision", () => {
  const blueprint = flowBlueprints.get("borrow_return")!;
  expect(blueprint.options.custody_only!.steps).toEqual([
    "browse",
    "reserve",
    "reserved",
    "prepare",
    "ready",
    "hand_out",
    "on_loan",
    "check_in",
    "condition",
    "flag_damage",
    "damage_held",
    "returned",
  ]);
  const fixture = flowFixtures.borrow_return;
  const frames = fixture.steps(fixture.data, "custody_only");
  expect(frames.reserved!.handoff).toBe("prepare");
  expect(frames.damage_held!.settled).toBe(true);
  expect(frames.damage_held!.handoff).toBeUndefined();
  expect(frames.returned!.settled).toBe(true);
});

it("offers no writes in the existing-schedule and received-reminder screens or host states", () => {
  const blueprint = flowBlueprints.get("recurring_reminders")!;
  const fixture = flowFixtures.recurring_reminders;
  expect(blueprint.options.view_only!.steps).toEqual(["schedule", "reminder_received"]);
  expect(fixture.start!("view_only")).toBe("schedule");
  for (const id of blueprint.options.view_only!.steps) {
    const step = blueprint.steps[id]!;
    expect(step.copy.primaryAction).toBeUndefined();
    expect(step.slots.actions).toBeUndefined();
    expect(step.slots.collection).toBeUndefined();
  }
  for (const [id, frame] of Object.entries(fixture.states(fixture.data, "view_only"))) {
    const state = blueprint.states[id as keyof typeof blueprint.states];
    const screen = previewScreen(id, state, frame, fixture.data, {}, false);
    expect(
      screen.components.some(({ c }) => ["Button", "Actions", "Field", "Choice", "Chips"].includes(c)),
    ).toBe(false);
    expect(JSON.stringify(screen)).not.toMatch(
      /Set a schedule|Schedule saved|Schedule not saved|Mark done|Dismiss reminder/,
    );
  }
});

it("requires explicit subject input even for quick entry and preserves both accepted facts", () => {
  const blueprint = flowBlueprints.get("log_entry")!;
  const fixture = flowFixtures.log_entry;
  expect(blueprint.steps.subject_fact!.slots.collection![0]!.component).toBe("Field");
  expect(blueprint.steps.subject_updated!.slots.facts![0]!.component).toBe("KeyValue");
  const frames = fixture.steps(fixture.data, "update_subject_quick");
  expect(frames.quick_log!.next).toBe("subject_fact");
  expect(frames.subject_fact!.next).toBe("saving");
  expect(frames.saved!.next).toBe("saving");
  const pending = { ...fixture.data, subject_pending: "yes" };
  expect(fixture.steps(pending, "update_subject").saving!.next).toBe("subject_updated");
  const accepted = { ...fixture.data, subject_time: "2026-11-29T18:45:00+02:00", subject_accepted: "yes" };
  const done = fixture.steps(accepted, "update_subject");
  expect(JSON.stringify(done.subject_updated)).toContain("29 Nov 2026, 18:45 UTC+02:00");
  expect(JSON.stringify(done.updated_history)).toContain("29 Nov 2026, 18:45 UTC+02:00");
  expect(done.correct_entry!.next).toBe("saving_correction");
  expect(done.corrected!.next).toBe("updated_history");
});

it("retains both requested and accepted subject times throughout the entry save", () => {
  const fixture = flowFixtures.log_entry;
  const data = { ...fixture.data, subject_requested: "yes", subject_time: "2026-11-29T18:45:00+02:00" };
  for (const frame of [
    fixture.steps(data, "update_subject").saving,
    ...["waiting", "error", "refusal"].map(
      (state) => fixture.states(data)[state as "waiting" | "error" | "refusal"],
    ),
  ]) {
    expect(JSON.stringify(frame)).toContain("29 Nov 2026, 18:45 UTC+02:00");
    expect(JSON.stringify(frame)).toContain("26 Nov 2026, 08:40 UTC");
    expect(frame!.settled).not.toBe(true);
  }
});
