import { prompt } from "../../entry/flow-check_in_queue.generated";
import type { FlowBlueprint } from "./blueprint";
import { screenParts } from "./screens";

const { alt, screen, step, facts, handoff, error, refusal, success } = screenParts("solv");
const visitor = step("visitor");
const reception = step("reception");
const attendant = step("attendant");
const queue = [
  ...alt(
    "List",
    "Use compact rows when staff scan several tickets; show arrival or readiness on each row before opening it.",
    { arrange: ["rows"], lead: ["none"], trail: ["chevron"] },
    "yelp_staff",
    "solv_staff",
  ),
  ...alt(
    "Card",
    "Spotlight one actionable ticket when staff need to read the service and readiness context before opening it.",
    { media: ["none"], detail: ["full"] },
    "yelp_staff",
    "solv_staff",
  ),
];
const wait = [
  ...alt(
    "Stats",
    "Use a labelled wait estimate or a trusted position only when the queue provides that number; neither is a countdown.",
    { arrange: ["grid", "rows"] },
    "yelp",
    "qless",
    "solv",
  ),
  ...alt(
    "Note",
    "Use a sentence for an estimate range, a variable order, or instructions when a numeric estimate is unavailable.",
    { tone: ["neutral"], media: ["none"] },
    "solv",
    "qless",
    "hig",
  ),
];
const waiting = screen(
  "detail",
  "Waiting for your turn",
  { summary: wait, facts: handoff },
  undefined,
  "record_arrive",
);
const called = alt(
  "Banner",
  "Announce a settled call with the actual destination and what to do now; don't rely on a notification or color alone.",
  { tone: ["good"] },
  "solv",
  "qless",
);
const done = success("Service complete");
const empty = screen(
  "list",
  "No active check-in",
  {
    highlight: alt(
      "Empty",
      "Explain that there is no active ticket and offer check-in only if admission is open.",
    ),
  },
  "Review check-in",
);

export const checkInQueue = {
  ...prompt,
  id: "check_in_queue" as const,
  title: "Check in and wait",
  roles: ["visitor", "reception", "attendant"],
  references: {
    solv: {
      app: "Solv",
      url: "https://www.solvhealth.com/for-providers/blog/solv-goes-contactless",
      observation:
        "Patients can record arrival from their phone, see an estimated wait and be told where to go when a room is ready.",
    },
    solv_staff: {
      app: "Solv",
      url: "https://www.solvhealth.com/for-providers/case-studies/mederi-urgent-care-faster-check-in-athena",
      observation:
        "A clinic's staff call patients back based on readiness; more urgent visits can change the order.",
    },
    yelp: {
      app: "Yelp Waitlist",
      url: "https://business.yelp.com/restaurants/products/new-yelp-for-restaurants-products-features/",
      observation:
        "Guests can register arrival at a kiosk and review their estimated wait and position without asking a host.",
    },
    yelp_staff: {
      app: "Yelp Waitlist",
      url: "https://apps.apple.com/us/app/yelp-guest-manager/id404226510",
      observation:
        "Hosts find party information in the waitlist and use row actions to update arrival and seating.",
    },
    qless: {
      app: "QLess",
      url: "https://apps.apple.com/us/app/qless/id1033286225",
      observation:
        "Visitors join a virtual line, see a forecast and position, and can move back if they need more time.",
    },
    hig: {
      app: "Apple HIG",
      url: "https://developer.apple.com/design/human-interface-guidelines/progress-indicators.md",
      observation:
        "A determinate indicator represents measurable advancement, not time spent waiting for a person.",
    },
  },
  steps: {
    check_in: visitor("detail", "Your check-in", { facts }, "Check in"),
    arrival_pending: visitor("detail", "Arrival sent", { summary: handoff }),
    arrivals: reception("list", "Arrivals to confirm", { collection: queue }),
    confirm_arrival: reception("detail", "Review arrival", { facts }, "Confirm arrival"),
    waiting: { role: "visitor", ...waiting },
    service_queue: attendant("list", "Ready to call", { collection: queue }),
    call_turn: attendant("detail", "Call {reference}", { facts }, "Call visitor"),
    called: visitor(
      "detail",
      "It's your turn",
      { summary: called, facts: handoff },
      undefined,
      "record_arrive",
    ),
    complete_service: attendant(
      "detail",
      "Finish service",
      {
        facts,
        context: alt("Note", "Remind the attendant that calling the visitor did not finish service."),
      },
      "Mark complete",
    ),
    completed: { role: "visitor", ...done },
    self_check_in: visitor("detail", "Join the queue", { facts }, "Join queue"),
    waiting_with_defer: visitor(
      "detail",
      waiting.copy.title,
      { summary: wait, facts: handoff },
      "Need more time",
      "record_arrive",
    ),
    defer_turn: visitor(
      "detail",
      "Move back in line?",
      {
        facts,
        actions: alt(
          "Actions",
          "Offer both keeping the current place and asking to move back; show the new status only after it settles.",
          { arrange: ["grid"] },
          "qless",
          "hig",
        ),
      },
      "Keep my place",
    ),
    deferred: visitor("detail", "Moved back in line", { summary: wait, facts: handoff }),
  },
  states: {
    empty: {
      ...empty,
      copy: { ...empty.copy, empty: "You aren't waiting in any queue." },
    },
    waiting: {
      ...waiting,
      copy: { ...waiting.copy, waiting: "Wait at {location}. We'll show where to go when it's your turn." },
    },
    error: error("Check-in not confirmed", "Review check-in"),
    refusal: refusal("Check-in not accepted"),
    success: done,
  },
  options: {
    self_check_in: {
      when: "Use instead of arrival submission and staff confirmation when the service can admit a visitor directly.",
      steps: ["self_check_in"],
    },
    defer_turn: {
      when: "Give an active visitor more time only when the queue can accept and settle a move back under the same ticket.",
      steps: ["waiting_with_defer", "defer_turn", "deferred"],
    },
  },
} satisfies FlowBlueprint;
