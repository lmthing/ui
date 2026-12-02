import { expect, expectTypeOf, it } from "vitest";
import {
  components,
  flowBlueprints,
  flowBlueprintRegistryOf,
  flowBlueprintSchema,
  flowStates,
  type FlowBlueprint,
  type FlowBlueprintId,
  type FlowBlueprintRegistry,
} from "@lmthing/ui/catalog";

const copy = (): FlowBlueprint => structuredClone(flowBlueprints.get("book_slot")!);
const collection = (flow: FlowBlueprint) => flow.steps.availability!.slots.collection!;

it("exports the matching preset ids, explicit state screens and researched booking choices", () => {
  expect(flowBlueprints.list.map(({ id }) => id)).toEqual([
    "request_approve",
    "book_slot",
    "report_issue",
    "manage_collection",
    "recurring_reminders",
    "borrow_return",
    "order_track",
    "invite_accept",
    "log_entry",
    "check_in_queue",
    "send_update",
    "pay_receipt",
    "find_and_filter",
    "assign_work_order",
    "message_reply",
    "review_rate",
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

it("separates queue admission, calling and completion, with two optional behavior changes", () => {
  const flow = flowBlueprints.get("check_in_queue");
  if (flow?.id !== "check_in_queue") throw new Error("Missing check_in_queue blueprint");
  expect(flow.roles).toEqual(["visitor", "reception", "attendant"]);
  expect(flow.steps.arrival_pending!.motion).toBeUndefined();
  expect(flow.steps.confirm_arrival?.role).toBe("reception");
  expect(flow.steps.call_turn?.role).toBe("attendant");
  expect(flow.steps.complete_service?.role).toBe("attendant");
  expect(flow.steps.completed?.kind).toBe("success");
  expect(flow.states.waiting.slots.summary?.map(({ component }) => component)).toEqual(["Stats", "Note"]);
  expect(flow.options.self_check_in?.steps).toEqual(["self_check_in"]);
  expect(flow.options.defer_turn?.steps).toEqual(["waiting_with_defer", "defer_turn", "deferred"]);
  expect(flow.states.refusal.slots.context?.map(({ component }) => component)).toEqual(["Note", "Banner"]);
  expect(flow.states.refusal.copy.primaryAction).toBeUndefined();
});

it("keeps update publication and reading separate from a decision or acknowledgment", () => {
  const flow: FlowBlueprint = flowBlueprints.get("send_update")!;
  expect(flow.roles).toEqual(["sender", "reader"]);
  expect(flow.steps.review?.role).toBe("sender");
  expect(flow.steps.shared?.slots.highlight?.map(({ component }) => component)).toEqual(["Success"]);
  expect(flow.steps.shared?.motion).toBeUndefined();
  expect(flow.steps.inbox?.slots.collection?.map(({ component }) => component)).toEqual(["List", "Card"]);
  expect(flow.steps.read?.role).toBe("reader");
  expect(flow.steps.read?.slots.actions).toBeUndefined();
  expect(flow.steps.access_closed?.slots.facts).toBeUndefined();
  expect(flow.states.waiting).not.toHaveProperty("motion");
  expect(flow.options.completion_digest?.steps).toEqual(["digest_wait"]);
});

it("separates collection membership from item creation and waiting from confirmation", () => {
  const flow: FlowBlueprint = flowBlueprints.get("manage_collection")!;
  expect(flow.roles).toEqual(["owner"]);
  expect(flow.steps.filter?.slots.collection?.map(({ component }) => component)).toEqual([
    "Chips",
    "Choice",
    "List",
  ]);
  expect(flow.options.link_existing?.steps).toEqual(["pick_existing", "link_existing"]);
  expect(flow.steps.saving?.slots.highlight).toBeUndefined();
  expect(flow.steps.saved?.slots.highlight?.[0]?.component).toBe("Success");
});

it("keeps physical custody and condition review distinct from reservation and drop-off", () => {
  const flow = flowBlueprints.get("borrow_return");
  if (flow?.id !== "borrow_return") throw new Error("Missing borrow_return blueprint");
  const { options, roles, steps } = flow;
  expect(roles).toEqual(["borrower", "lender"]);
  expect(options.direct_handoff?.steps).toEqual(["hand_out"]);
  expect(options.documented_drop_off?.steps).toEqual(["on_loan_drop_off", "drop_off", "drop_off_sent"]);
  expect(options.partial_return?.steps).toEqual(["partial_check_in", "partial_received"]);
  expect(steps.reserved).toBeDefined();
  expect(steps.reserved?.motion).toBeUndefined();
  expect(steps.ready).toBeDefined();
  expect(steps.ready?.motion).toBeUndefined();
  expect(steps.drop_off_sent).toBeDefined();
  expect(steps.drop_off_sent?.motion).toBeUndefined();
  expect(steps.on_loan?.motion).toBe("record_arrive");
  expect(steps.damage_held?.motion).toBe("record_arrive");
  expect(steps.review_damage?.role).toBe("lender");
});

it("captures find_and_filter slots, options, and motion signatures", () => {
  const flow = flowBlueprints.get("find_and_filter");
  if (flow?.id !== "find_and_filter") throw new Error("Missing find_and_filter blueprint");
  expect(flow.roles).toEqual(["seeker", "curator"]);
  expect(Object.keys(flow.options)).toEqual(["filter_sheet", "structured_filters", "saved_views"]);
  expect(flow.options.filter_sheet?.steps).toEqual(["filter_sheet"]);
  expect(flow.options.structured_filters?.steps).toEqual(["rule_builder"]);
  expect(flow.options.saved_views?.steps).toEqual(["save_view", "view_saved"]);
  expect(flow.steps.results?.slots.collection?.map(({ component }) => component)).toEqual([
    "List",
    "WorkQueueRow",
    "MapList",
    "ProductGrid",
  ]);
  expect(flow.steps.filter_sheet?.motion).toBe("count_up");
  expect(flow.steps.results?.motion).toBe("count_up");
  expect(flow.states.success.motion).toBe("count_up");
  expect(flow.steps.view_saved?.motion).toBe("record_arrive");
});

it("bounds registry types to the blueprint id union and FlowBlueprint values", () => {
  expectTypeOf(flowBlueprints).toEqualTypeOf<FlowBlueprintRegistry<FlowBlueprintId>>();
  expectTypeOf(flowBlueprints.list).toEqualTypeOf<readonly FlowBlueprint<FlowBlueprintId>[]>();
  expectTypeOf(flowBlueprints.get("book_slot")).toEqualTypeOf<FlowBlueprint<FlowBlueprintId> | undefined>();
  const alpha: FlowBlueprint<"alpha"> = { ...copy(), id: "alpha" };
  const beta: FlowBlueprint<"beta"> = { ...copy(), id: "beta" };
  const registry = flowBlueprintRegistryOf([alpha, beta], components);
  expectTypeOf(registry).toEqualTypeOf<FlowBlueprintRegistry<"alpha" | "beta">>();
  expectTypeOf(registry.list[0]!.steps).toEqualTypeOf<FlowBlueprint["steps"]>();
  expectTypeOf(registry.list[0]!.states).toEqualTypeOf<FlowBlueprint["states"]>();
  expect(registry.get("alpha")?.id).toBe("alpha");
  expect(registry.get("beta")?.id).toBe("beta");
  expect(registry.get("alpha")).toBe(alpha);
  expect(registry.list).toEqual([alpha, beta]);

  const inferred = flowBlueprintRegistryOf(
    [
      { ...copy(), id: "gamma" },
      { ...copy(), id: "delta" },
    ],
    components,
  );
  expectTypeOf(inferred).toEqualTypeOf<FlowBlueprintRegistry<"gamma" | "delta">>();
  expectTypeOf(flowBlueprintRegistryOf([copy()], components)).toEqualTypeOf<FlowBlueprintRegistry>();
});

it("keeps live tracking, fulfillment control, and delivery proof distinct in order_track", () => {
  const flow = flowBlueprints.get("order_track");
  if (flow?.id !== "order_track") throw new Error("Missing order_track blueprint");
  const { options, roles, steps, states } = flow;
  expect(roles).toEqual(["customer", "fulfillment"]);
  expect(options.courier_contact?.steps).toEqual(["live_tracking_contact", "contact_courier"]);
  expect(options.post_delivery_tip?.steps).toEqual(["delivered_tip", "rate_and_tip", "rating_saved"]);
  expect(options.multi_order_hub?.steps).toEqual(["add_tracking"]);
  expect(steps.live_tracking?.slots.summary?.map(({ component }) => component)).toEqual(["Banner", "Stats"]);
  expect(steps.live_tracking?.slots.highlight?.map(({ component }) => component)).toEqual([
    "Card",
    "HandoffReceipt",
  ]);
  expect(steps.live_tracking?.slots.related?.map(({ component }) => component)).toEqual(["Timeline", "List"]);
  expect(steps.order_placed).toBeDefined();
  expect(steps.order_placed?.motion).toBeUndefined();
  expect(states.waiting.motion).toBeUndefined();
  expect(steps.delivered?.motion).toBe("record_arrive");
  expect(steps.delivered_tip?.motion).toBe("record_arrive");
  expect(steps.rating_saved?.motion).toBe("record_arrive");
  expect(states.success.motion).toBe("record_arrive");
  expect(steps.fulfillment_detail?.role).toBe("fulfillment");
  for (const other of flowBlueprints.list) {
    if (other.id !== flow.id) expect(other.pick).not.toBe(flow.pick);
  }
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

it("keeps invite composition, approval holds, verification, and refusal distinct", () => {
  const flow = flowBlueprints.get("invite_accept");
  if (flow?.id !== "invite_accept") throw new Error("Missing invite_accept blueprint");
  const { options, roles, steps, states } = flow;
  expect(roles).toEqual(["inviter", "invitee"]);
  expect(options.resource_scoped_guest?.steps).toEqual(["choose_scope"]);
  expect(options.explicit_accept_decline?.steps).toEqual(["preview_decision", "declined"]);
  expect(options.admin_approval?.steps).toEqual(["awaiting_approval", "admin_review", "approval_denied"]);
  expect(steps.invite_landing?.slots.header.map(({ component }) => component)).toEqual(["Header", "Hero"]);
  expect(steps.compose?.slots.collection?.map(({ component }) => component)).toEqual(["Field", "Chips"]);
  expect(steps.verify_identity?.slots.collection?.map(({ component }) => component)).toEqual([
    "Field",
    "Choice",
  ]);
  expect(steps.invite_sent?.motion).toBe("record_arrive");
  expect(steps.awaiting_approval?.motion).toBe("record_arrive");
  expect(steps.joined?.motion).toBe("record_arrive");
  expect(steps.declined?.motion).toBeUndefined();
  expect(steps.approval_denied?.motion).toBeUndefined();
  expect(states.refusal.motion).toBeUndefined();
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
