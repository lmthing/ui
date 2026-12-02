import { prompt } from "../../entry/flow-assign_work_order.generated";
import type { FlowBlueprint } from "./blueprint";
import { screenParts } from "./screens";

const { alt, screen, step, facts, field, handoff, error, refusal, success } = screenParts("maintainx");
const dispatcher = step("dispatcher");
const technician = step("technician");
const requester = step("requester");
const queue = [
  ...alt(
    "WorkQueueRow",
    "Scan operational work by reference, urgency, owner and due window.",
    { detail: ["full", "brief"] },
    "upkeep",
    "linear",
  ),
  ...alt(
    "List",
    "Group scheduled jobs by technician or shift with explicit time windows; use rows, not a pretend time grid.",
    {
      arrange: ["rows"],
      group: ["sections", "none"],
      lead: ["none", "icon"],
      trail: ["chevron"],
      detail: ["full"],
    },
    "servicetitan",
    "maintainx",
  ),
];
const candidates = [
  ...alt(
    "Choice",
    "Choose one qualified owner using skill match, availability and open-work counts in labelled rows.",
    { detail: ["full"] },
    "maintainx",
    "upkeep",
    "servicetitan",
  ),
  ...alt(
    "List",
    "Open eligible technician records, even a single candidate, using text identity and row presses without requiring avatars or workload data.",
    { arrange: ["rows"], lead: ["none"], trail: ["chevron"], detail: ["full"] },
    "maintainx",
    "upkeep",
    "linear",
  ),
];
const decision = alt(
  "Actions",
  "Separate the next work transition from the safe alternative; use explicit verb-led labels.",
  { arrange: ["rows", "grid"] },
  "linear",
  "upkeep",
);
const checks = alt(
  "Checklist",
  "Show mandatory procedure checks with evidence requirements; a tick alone is not a photo or signature.",
  { detail: ["full"] },
  "maintainx",
  "upkeep",
);
const context = alt(
  "Note",
  "Keep the current owner, blocker or unmet requirement beside the retained work record.",
  { tone: ["neutral"] },
  "upkeep",
  "linear",
);
const completed = screen(
  "success",
  "Work order completed",
  success("Work order completed").slots,
  "View status",
  "record_arrive",
);

export const assignWorkOrder: FlowBlueprint<"assign_work_order"> = {
  ...prompt,
  id: "assign_work_order",
  title: "Assign a work order",
  roles: ["dispatcher", "technician", "requester"],
  references: {
    maintainx: {
      app: "MaintainX",
      url: "https://www.getmaintainx.com/features/work-order-software/",
      observation:
        "Asset work orders combine priority and assignment with procedures, labor, parts and mobile sign-off.",
    },
    servicetitan: {
      app: "ServiceTitan",
      url: "https://www.servicetitan.com/features/dispatch-software",
      observation:
        "Dispatch compares technician skills, check-in availability and scheduled windows, then follows live job status.",
    },
    upkeep: {
      app: "UpKeep",
      url: "https://www.upkeep.com/product/work-order-management",
      observation:
        "Requester intake is triaged into assigned work with mobile status, parts holds and an audit trail.",
    },
    linear: {
      app: "Linear",
      url: "https://linear.app/docs/triage",
      observation:
        "A separate inbox vets incoming reports before priority and single-owner assignment into active work.",
    },
  },
  steps: {
    queue: dispatcher("list", "Work orders", { collection: queue }, "New work order"),
    create: dispatcher("form", "Scope work order", { collection: field }, "Choose technician"),
    assign: dispatcher(
      "form",
      "Assign technician",
      { facts, collection: candidates, summary: context },
      "Assign & dispatch",
    ),
    dispatched: dispatcher("detail", "Dispatch sent", { summary: handoff, facts }),
    oversight: dispatcher("list", "Dispatch oversight", { collection: queue, context }, "Reassign"),
    // DispatchTimeline is proposed in docs/flows/components/DispatchTimeline.md; time-labelled List rows are the existing fallback, not a resource × hours board.
    reassign: dispatcher(
      "form",
      "Reassign work order",
      { facts, collection: candidates, context },
      "Transfer work",
    ),
    transferred: dispatcher("detail", "Ownership transferred", { summary: handoff, facts }),
    assigned: technician("list", "Assigned work", { collection: queue }),
    acknowledge: technician("detail", "Work order {reference}", { facts, context }, "Accept dispatch"),
    accepted: technician(
      "detail",
      "Dispatch acknowledged",
      { summary: handoff, facts },
      "Start work",
      "record_arrive",
    ),
    execute: technician(
      "detail",
      "Work order {reference}",
      { facts, context, actions: decision },
      "Complete work",
    ),
    completed: { role: "technician", ...completed },
    status: requester("detail", "Work order status", { facts, context }),
    intake: requester("form", "Report work needed", { collection: field }, "Submit request"),
    received: requester("detail", "Awaiting triage", { summary: handoff, facts }),
    triage: dispatcher(
      "form",
      "Triage request",
      {
        facts,
        summary: context,
        collection: alt(
          "Choice",
          "Set the effective priority before accepting, linking a duplicate or declining incoming work.",
          { detail: ["full"] },
          "linear",
          "upkeep",
        ),
        actions: decision,
      },
      "Triage & assign",
    ),
    declined: { role: "requester", ...refusal("Request not dispatched") },
    procedure: technician(
      "form",
      "Required checks",
      { collection: checks, facts },
      "Log work",
      "check_burst",
    ),
    log_work: technician(
      "form",
      "Labor and parts",
      {
        collection: field,
        facts: alt(
          "Timer",
          "Use a stopwatch for active labor only; stop before holding or transferring work.",
          { figures: ["exact"] },
          "maintainx",
        ),
      },
      "Review sign-off",
      "timer_spin",
    ),
    sign_off: technician(
      "form",
      "Sign off & close",
      { facts, collection: field, context },
      "Complete & sign off",
    ),
    hold: technician("form", "Put work on hold", { facts, collection: field }, "Save blocker"),
    waiting_parts: technician("detail", "Waiting on parts", { facts, context }, "Resume work"),
    rollover: dispatcher(
      "form",
      "Move to next cycle",
      { facts, collection: field, context },
      "Save next cycle",
    ),
    check_in: technician(
      "form",
      "Shift availability",
      {
        collection: alt(
          "Choice",
          "Declare checked-in or checked-out availability before assignment for this shift.",
          { detail: ["full"] },
          "servicetitan",
        ),
      },
      "Confirm availability",
    ),
  },
  states: {
    empty: {
      ...screen(
        "list",
        "{queue_title}",
        {
          highlight: alt(
            "Empty",
            "Distinguish no unassigned requests from no assigned work for this shift.",
            { detail: ["full"] },
            "upkeep",
            "servicetitan",
          ),
          context,
        },
        "New work order",
      ),
      copy: { title: "{queue_title}", primaryAction: "New work order", empty: "{empty_line}" },
    },
    waiting: {
      ...screen("detail", "Waiting for technician", { summary: handoff, facts }),
      copy: {
        title: "Waiting for technician",
        waiting: "{reference} dispatched to {technician}; acknowledgement pending.",
      },
    },
    error: error("Work not saved", "Review retained work"),
    refusal: screen("detail", "Requirements not met", { facts, context }, "Review requirements"),
    success: completed,
  },
  options: {
    intake_triage: {
      when: "Use requester intake and a separate vetting boundary instead of direct creation when reports need prioritization, duplicate linking or refusal.",
      steps: ["intake", "received", "triage", "declined"],
    },
    structured_execution: {
      when: "Replace lightweight completion with required procedures, labor/parts logging, evidence and sign-off for regulated or billed physical work.",
      steps: ["procedure", "log_work", "sign_off"],
    },
    parts_hold: {
      when: "Pause physical repair work with a recorded parts blocker and surface it to dispatch instead of rolling it into a cycle.",
      steps: ["hold", "waiting_parts"],
    },
    cycle_rollover: {
      when: "Move incomplete knowledge work into the next time-boxed cycle instead of inventing a physical parts hold.",
      steps: ["rollover"],
    },
    shift_check_in: {
      when: "Gate assignment on explicit on-duty availability for shift-based fleets instead of an always-assignable directory.",
      steps: ["check_in"],
    },
  },
};
