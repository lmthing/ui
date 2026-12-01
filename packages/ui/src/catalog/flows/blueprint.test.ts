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
    "log_entry",
    "pay_receipt",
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

it("separates payment authorization, pending holds, confirmation, archival receipts and payee settlement", () => {
  const flow = flowBlueprints.get("pay_receipt");
  if (flow?.id !== "pay_receipt") throw new Error("Missing pay_receipt blueprint");
  const { options, roles, steps, states } = flow;
  expect(roles).toEqual(["payer", "payee"]);
  expect(options.tipping!.steps).toEqual(["select_tip", "custom_tip"]);
  expect(options.social_memo!.steps).toEqual(["add_memo"]);
  expect(options.receipt_delivery!.steps).toEqual(["delivery_choice", "delivery_saved"]);
  expect(steps.charge!.slots.collection!.map(({ component }) => component)).toEqual(["List", "Card"]);
  expect(steps.select_tip!.slots.collection!.map(({ component }) => component)).toEqual(["Chips", "Choice"]);
  expect(steps.confirmed!.slots.highlight!.map(({ component }) => component)).toEqual(["Success", "Card"]);
  expect(steps.confirmed!.slots.facts!.map(({ component }) => component)).toEqual([
    "HandoffReceipt",
    "KeyValue",
  ]);
  expect(steps.receipt_detail!.slots.related!.map(({ component }) => component)).toEqual([
    "List",
    "FileList",
    "Timeline",
  ]);
  expect(steps.ledger!.slots.collection!.map(({ component }) => component)).toEqual(["List", "Card"]);
  expect(steps.pending).toBeDefined();
  expect(steps.dispute_sent).toBeDefined();
  expect(steps.pending!.motion).toBeUndefined();
  expect(steps.dispute_sent!.motion).toBeUndefined();
  expect(states.waiting.motion).toBeUndefined();
  expect(states.error.motion).toBeUndefined();
  expect(states.refusal.motion).toBeUndefined();
  expect(steps.confirmed!.motion).toBe("record_arrive");
  expect(steps.refunded!.motion).toBe("record_arrive");
  expect(steps.ledger!.motion).toBe("count_up");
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
