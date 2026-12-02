import { expect, it } from "vitest";
import { flowBlueprints, flowBlueprintRegistryOf, components } from "@lmthing/ui/catalog";

it("registers dispatch roles, researched alternatives and each behavioral option", () => {
  const flow = flowBlueprints.get("assign_work_order")!;
  expect(flow.roles).toEqual(["dispatcher", "technician", "requester"]);
  expect(flow.steps.queue!.slots.collection!.map(({ component }) => component)).toEqual([
    "WorkQueueRow",
    "List",
  ]);
  expect(Object.keys(flow.options)).toEqual([
    "intake_triage",
    "structured_execution",
    "parts_hold",
    "cycle_rollover",
    "shift_check_in",
  ]);
  expect(flow.options.structured_execution!.steps).toEqual(["procedure", "log_work", "sign_off"]);
  expect(flowBlueprintRegistryOf([flow], components).get(flow.id)).toBe(flow);
  expect(flow.pick).toContain("qualified, available owner");
  expect(flow.avoid).toContain("report_issue");
});

it("reserves receipt motion for acknowledgement and keeps procedure and timer signatures", () => {
  const { steps, states } = flowBlueprints.get("assign_work_order")!;
  expect(steps.dispatched!.motion).toBeUndefined();
  expect(steps.received!.motion).toBeUndefined();
  expect(states.waiting.motion).toBeUndefined();
  expect(steps.accepted!.motion).toBe("record_arrive");
  expect(steps.completed!.motion).toBe("record_arrive");
  expect(steps.procedure!.motion).toBe("check_burst");
  expect(steps.log_work!.motion).toBe("timer_spin");
  expect(states.refusal.motion).toBeUndefined();
});
