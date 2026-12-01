import { expect, it } from "vitest";
import {
  components,
  flowBlueprints,
  flowBlueprintRegistryOf,
  flowBlueprintSchema,
  flowStates,
  type FlowBlueprint,
} from "@lmthing/ui/catalog";

const copy = (): FlowBlueprint => structuredClone(flowBlueprints.get("book_slot")!);
const collection = (flow: FlowBlueprint) => flow.steps.availability!.slots.collection!;

it("exports the matching preset ids, explicit state screens and researched booking choices", () => {
  expect(flowBlueprints.list.map(({ id }) => id)).toEqual([
    "request_approve",
    "book_slot",
    "report_issue",
    "recurring_reminders",
    "borrow_return",
    "order_track",
    "log_entry",
  ]);
  for (const flow of flowBlueprints.list) {
    expect(Object.keys(flow.states)).toEqual(flowStates);
    expect(
      new Set(
        Object.values(flow.references)
          .map(({ app }) => app)
          .filter((app) => !["Material 3", "Apple HIG"].includes(app)),
      ).size,
    ).toBeGreaterThanOrEqual(3);
  }
  expect(collection(copy()).map(({ component }) => component)).toEqual(["Chips", "Calendar", "List"]);
  const approval: FlowBlueprint = flowBlueprints.get("request_approve")!;
  const report: FlowBlueprint = flowBlueprints.get("report_issue")!;
  expect(approval.steps.inbox?.slots.collection).toHaveLength(2);
  expect(report.steps.queue?.slots.collection).toHaveLength(2);
  expect(flowBlueprints.get("missing")).toBeUndefined();
});

it("keeps physical custody and condition review distinct from reservation and drop-off", () => {
  const flow = flowBlueprints.get("borrow_return");
  if (flow?.id !== "borrow_return") throw new Error("Missing borrow_return blueprint");
  const { options, roles, steps } = flow;
  expect(roles).toEqual(["borrower", "lender"]);
  expect(options.direct_handoff.steps).toEqual(["hand_out"]);
  expect(options.documented_drop_off.steps).toEqual(["on_loan_drop_off", "drop_off", "drop_off_sent"]);
  expect(options.partial_return.steps).toEqual(["partial_check_in", "partial_received"]);
  expect(steps.reserved.motion).toBeUndefined();
  expect(steps.ready.motion).toBeUndefined();
  expect(steps.drop_off_sent.motion).toBeUndefined();
  expect(steps.on_loan.motion).toBe("record_arrive");
  expect(steps.damage_held.motion).toBe("record_arrive");
  expect(steps.review_damage.role).toBe("lender");
});

it("keeps live tracking, fulfillment control, and delivery proof distinct in order_track", () => {
  const flow = flowBlueprints.get("order_track");
  if (flow?.id !== "order_track") throw new Error("Missing order_track blueprint");
  const { options, roles, steps, states } = flow;
  expect(roles).toEqual(["customer", "fulfillment"]);
  expect(options.courier_contact.steps).toEqual(["live_tracking_contact", "contact_courier"]);
  expect(options.post_delivery_tip.steps).toEqual(["delivered_tip", "rate_and_tip", "rating_saved"]);
  expect(options.multi_order_hub.steps).toEqual(["add_tracking"]);
  expect(steps.live_tracking.slots.summary?.map(({ component }) => component)).toEqual(["Banner", "Stats"]);
  expect(steps.live_tracking.slots.highlight?.map(({ component }) => component)).toEqual([
    "Card",
    "HandoffReceipt",
  ]);
  expect(steps.live_tracking.slots.related?.map(({ component }) => component)).toEqual(["Timeline", "List"]);
  expect(steps.order_placed.motion).toBeUndefined();
  expect(states.waiting.motion).toBeUndefined();
  expect(steps.delivered.motion).toBe("record_arrive");
  expect(steps.delivered_tip.motion).toBe("record_arrive");
  expect(steps.rating_saved.motion).toBe("record_arrive");
  expect(states.success.motion).toBe("record_arrive");
  expect(steps.fulfillment_detail.role).toBe("fulfillment");
  for (const other of flowBlueprints.list) {
    if (other.id !== flow.id) expect(other.pick).not.toBe(flow.pick);
  }
});

it.each([
  ["no alternatives", (flow: FlowBlueprint) => collection(flow).splice(0)],
  ["too many alternatives", (flow: FlowBlueprint) => collection(flow).push(...collection(flow))],
  ["no refs", (flow: FlowBlueprint) => (collection(flow)[0]!.refs = [])],
  ["multi-line when", (flow: FlowBlueprint) => (collection(flow)[0]!.when = "Pick\none")],
  ["no refusal screen", (flow: FlowBlueprint) => Reflect.deleteProperty(flow.states, "refusal")],
  ["no waiting copy", (flow: FlowBlueprint) => Reflect.deleteProperty(flow.states.waiting.copy, "waiting")],
  ["unknown motion name", (flow: FlowBlueprint) => Object.assign(flow.states.success, { motion: "burst" })],
])("rejects %s at the schema boundary", (_problem, change) => {
  const flow = copy();
  change(flow);
  expect(flowBlueprintSchema.safeParse(flow).success).toBe(false);
});

it.each([
  ["Missing", {}, /unknown component/],
  ["Header", {}, /not in the collection family/],
  ["Chips", { arrange: ["strip"] }, /unsupported arrange.strip/],
  ["Chips", { lead: ["thumb"] }, /unsupported lead.thumb/],
])("checks %s %j against actual components and their shared axes", (component, variants, message) => {
  const flow = copy();
  Object.assign(collection(flow)[0]!, { component, variants });
  expect(() => flowBlueprintRegistryOf([flow], components)).toThrow(message);
});

it("checks ref ids, options, roles, motion fit, and registry uniqueness", () => {
  const rejects = (change: (flow: FlowBlueprint) => void, message: RegExp) => {
    const flow = copy();
    change(flow);
    expect(() => flowBlueprintRegistryOf([flow], components)).toThrow(message);
  };
  rejects((flow) => (collection(flow)[0]!.refs = ["missing"]), /unknown reference/);
  rejects((flow) => (flow.steps.review!.role = "missing"), /unknown role/);
  rejects((flow) => flow.options.request_confirm!.steps.push("missing"), /unknown step/);
  rejects((flow) => (flow.states.success.motion = "calendar_sweep"), /has no matching component/);
  expect(() => flowBlueprintRegistryOf([copy(), copy()], components)).toThrow(/duplicate blueprint/);
});
