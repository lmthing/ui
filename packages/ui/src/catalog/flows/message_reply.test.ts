import { expect, it } from "vitest";
import { components, flowBlueprints, flowBlueprintRegistryOf } from "@lmthing/ui/catalog";

it("registers messaging roles, slot alternatives, and all researched options", () => {
  const flow = flowBlueprints.get("message_reply")!;
  expect(flow.roles).toEqual(["participant", "responder"]);
  expect(flow.steps.inbox!.slots.collection!.map(({ component }) => component)).toEqual([
    "List",
    "WorkQueueRow",
  ]);
  expect(flow.steps.triage!.slots.collection!.map(({ component }) => component)).toEqual([
    "WorkQueueRow",
    "List",
  ]);
  expect(flow.steps.thread!.slots.header.map(({ component }) => component)).toEqual(["Header", "Profile"]);
  expect(flow.steps.thread!.slots.collection!.map(({ component }) => component)).toEqual(["Bubbles"]);
  expect(flow.steps.thread!.slots.actions!.map(({ component }) => component)).toEqual([
    "Composer",
    "Actions",
  ]);
  expect(Object.keys(flow.options)).toEqual([
    "threaded_replies",
    "support_queue_sla",
    "responder_accelerators",
    "post_close_rating",
  ]);
  expect(flow.options.threaded_replies!.steps).toEqual(["sub_thread", "thread_reply_posted"]);
  expect(flow.options.support_queue_sla!.steps).toEqual(["queue_wait"]);
  expect(flow.options.responder_accelerators!.steps).toEqual(["quick_reply_respond"]);
  expect(flow.options.post_close_rating!.steps).toEqual(["rate_conversation", "rating_saved"]);
  expect(flowBlueprintRegistryOf([flow], components).get(flow.id)).toBe(flow);
  for (const other of flowBlueprints.list) {
    if (other.id !== flow.id) expect(other.pick).not.toBe(flow.pick);
  }
  expect(flow.avoid).toContain("send_update");
});

it("keeps motion limited to settled outcomes and omits Composer on refusal", () => {
  const { steps, states } = flowBlueprints.get("message_reply")!;
  expect(steps.thread!.motion).toBeUndefined();
  expect(steps.queue_wait!.motion).toBeUndefined();
  expect(steps.snoozed!.motion).toBeUndefined();
  expect(steps.resolved!.motion).toBe("record_arrive");
  expect(steps.rating_saved!.motion).toBe("record_arrive");
  expect(states.waiting.motion).toBeUndefined();
  expect(states.error.motion).toBeUndefined();
  expect(states.refusal.motion).toBeUndefined();
  expect(states.success.motion).toBe("record_arrive");
  expect(states.refusal.slots.actions?.some(({ component }) => component === "Composer")).toBe(false);
});
