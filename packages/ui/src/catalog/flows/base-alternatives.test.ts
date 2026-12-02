import { expect, it } from "vitest";
import { components, flowBlueprints, type FlowSlot, type FlowState } from "@lmthing/ui/catalog";

// H20 round 2's ordinary-text carry inputs, plus U24's newer work-order screens.
const cases = [
  ["request_approve", "steps.pending", "facts"],
  ["request_approve", "states.waiting", "facts"],
  ["book_slot", "steps.awaiting_host", "facts"],
  ["book_slot", "steps.confirmed", "result"],
  ["book_slot", "steps.cancelled", "facts"],
  ["book_slot", "states.waiting", "facts"],
  ["report_issue", "steps.reported", "facts"],
  ["report_issue", "states.waiting", "facts"],
  ["manage_collection", "steps.saving", "facts"],
  ["manage_collection", "states.waiting", "facts"],
  ["recurring_reminders", "steps.completion_rule", "facts"],
  ["recurring_reminders", "steps.due_with_controls", "facts"],
  ["recurring_reminders", "states.error", "facts"],
  ["borrow_return", "steps.reserved", "facts"],
  ["borrow_return", "steps.ready", "facts"],
  ["borrow_return", "steps.on_loan", "facts"],
  ["borrow_return", "steps.on_loan_drop_off", "facts"],
  ["borrow_return", "steps.drop_off_sent", "facts"],
  ["borrow_return", "steps.partial_received", "facts"],
  ["borrow_return", "steps.condition", "facts"],
  ["borrow_return", "steps.damage_held", "facts"],
  ["borrow_return", "states.waiting", "facts"],
  ["order_track", "steps.order_placed", "facts"],
  ["order_track", "steps.live_tracking", "facts"],
  ["order_track", "steps.live_tracking_contact", "facts"],
  ["invite_accept", "steps.invite_sent", "facts"],
  ["invite_accept", "steps.awaiting_approval", "facts"],
  ["invite_accept", "states.waiting", "facts"],
  ["log_entry", "steps.history", "collection"],
  ["log_entry", "steps.updated_history", "collection"],
  ["log_entry", "steps.read_only_history", "collection"],
  ["check_in_queue", "steps.arrival_pending", "facts"],
  ["check_in_queue", "steps.waiting", "facts"],
  ["check_in_queue", "steps.called", "facts"],
  ["check_in_queue", "steps.waiting_with_defer", "facts"],
  ["check_in_queue", "steps.deferred", "facts"],
  ["check_in_queue", "states.waiting", "facts"],
  ["send_update", "steps.digest_wait", "facts"],
  ["send_update", "states.waiting", "facts"],
  ["pay_receipt", "steps.charge", "facts"],
  ["pay_receipt", "steps.pending", "facts"],
  ["pay_receipt", "steps.delivery_saved", "facts"],
  ["pay_receipt", "steps.receipt_shared", "facts"],
  ["pay_receipt", "steps.dispute_sent", "facts"],
  ["pay_receipt", "steps.receipt_resent", "facts"],
  ["pay_receipt", "states.waiting", "facts"],
  ["assign_work_order", "steps.dispatched", "facts"],
  ["assign_work_order", "steps.transferred", "facts"],
  ["assign_work_order", "steps.accepted", "facts"],
  ["assign_work_order", "steps.received", "facts"],
  ["assign_work_order", "states.waiting", "facts"],
  ["assign_work_order", "steps.assign", "choices"],
  ["assign_work_order", "steps.reassign", "choices"],
] as const;

it.each(cases)("%s %s carries %s without domain metadata", (id, key, requirement) => {
  const flow = flowBlueprints.get(id)!;
  const [group, name] = key.split(".");
  const screen = group === "steps" ? flow.steps[name!]! : flow.states[name as FlowState];
  const slot: FlowSlot =
    requirement === "result" ? "highlight" : requirement === "choices" ? "collection" : requirement;
  const component = requirement === "facts" ? "KeyValue" : requirement === "result" ? "Success" : "List";
  const alternative = screen.slots[slot]?.find((entry) => entry.component === component);
  expect(alternative, key).toBeDefined();
  expect(screen.slots[slot]!.length).toBeLessThanOrEqual(4);
  expect(
    alternative!.refs.some((ref) => !["Apple HIG", "Material 3"].includes(flow.references[ref]!.app)),
  ).toBe(true);
  const variants = Object.fromEntries(
    Object.entries(alternative!.variants).map(([axis, values]) => [axis, values[0]]),
  );
  const props =
    component === "KeyValue"
      ? { pairs: [{ label: "Context", value: "Ordinary text" }] }
      : component === "Success"
        ? { title: "Saved", sub: "The record is available." }
        : { rows: [{ title: "Only record", goto: "record_detail" }] };
  const parsed = components[component].props.parse({ ...props, ...variants });
  if ("rows" in parsed)
    expect(parsed.rows).toMatchObject([{ title: "Only record", goto: "record_detail", root: "press" }]);
});

it("keeps unauthorized updates private rather than inventing a facts carrier", () => {
  expect(flowBlueprints.get("send_update")!.steps.access_closed!.slots.facts).toBeUndefined();
});
