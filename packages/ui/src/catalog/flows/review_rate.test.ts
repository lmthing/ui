import { expect, it } from "vitest";
import { components, flowBlueprints, flowBlueprintRegistryOf } from "@lmthing/ui/catalog";

it("registers review_rate roles, slot alternatives, and behavioral options", () => {
  const flow = flowBlueprints.get("review_rate")!;
  expect(flow.roles).toEqual(["reviewer", "subject"]);
  expect(flow.steps.prompt!.slots.highlight?.map(({ component }) => component)).toEqual(["Scale"]);
  expect(flow.steps.tags!.slots.collection?.map(({ component }) => component)).toEqual(["Chips", "Choice"]);
  expect(flow.steps.write!.slots.collection?.map(({ component }) => component)).toEqual([
    "Composer",
    "Field",
  ]);
  expect(flow.steps.write!.slots.related?.map(({ component }) => component)).toEqual(["FileList", "Gallery"]);
  expect(flow.steps.inbox!.slots.summary?.map(({ component }) => component)).toEqual(["Review", "Stats"]);
  expect(flow.steps.inbox!.slots.collection?.map(({ component }) => component)).toEqual(["Review", "List"]);
  expect(Object.keys(flow.options)).toEqual([
    "double_blind",
    "moderation_queue",
    "subcategory_ratings",
    "private_note",
    "post_service_tip",
  ]);
  expect(flow.options.double_blind!.steps).toEqual(["blind_hold"]);
  expect(flow.options.moderation_queue!.steps).toEqual(["moderation_hold"]);
  expect(flow.options.subcategory_ratings!.steps).toEqual(["sub_ratings"]);
  expect(flow.options.private_note!.steps).toEqual(["private_note"]);
  expect(flow.options.post_service_tip!.steps).toEqual(["add_tip", "custom_tip"]);
  expect(flowBlueprintRegistryOf([flow], components).get(flow.id)).toBe(flow);
  expect(flow.pick).toContain("rates and writes feedback");
  expect(flow.avoid).toContain("report_issue");
});

it("applies record_arrive only to settled outcomes and keeps holds/errors quiet", () => {
  const { steps, states } = flowBlueprints.get("review_rate")!;
  expect(steps.published!.motion).toBe("record_arrive");
  expect(steps.blind_hold!.motion).toBe("record_arrive");
  expect(steps.reply_posted!.motion).toBe("record_arrive");
  expect(states.success.motion).toBe("record_arrive");
  expect(steps.inbox!.motion).toBe("count_up");
  expect(steps.moderation_hold!.motion).toBeUndefined();
  expect(states.waiting.motion).toBeUndefined();
  expect(states.error.motion).toBeUndefined();
  expect(states.refusal.motion).toBeUndefined();
});
