import { actions, banner, facts, note, receipt, result, type FlowFixture } from "./frames";

const data = {
  reference: "Q-024",
  service: "Walk-in visit",
  location: "the main lobby",
  destination: "Room 3",
};
const { reference, service, location, destination } = data;
const place = "Main lobby";
const details = facts([
  ["Ticket", reference],
  ["Service", service],
  ["Check-in point", place],
]);
const waitHere = `Wait in ${location}.`;
const closed = "This queue is closed. Ask reception what to do next.";
const queue = (status: string, goto: string) => ({
  List: { rows: [{ title: reference, meta: `${service} · ${status}`, goto }] },
  Card: { title: reference, meta: service, body: `Check-in point: ${place}`, badge: status, goto },
});
const waiting = (minutes: string, from: string, summary?: string) => ({
  settled: true,
  handoff: "service_queue",
  slots: {
    summary: {
      ...note(`About ${minutes} min until your turn.`),
      Stats: { tiles: [{ label: "Estimated wait", value: minutes, unit: "min" }] },
    },
    facts: receipt(service, reference, from, "Attendant", "received", summary),
  },
});
const complete = {
  settled: true,
  slots: {
    highlight: result("Your visit is complete", "You're no longer in the queue.", "check"),
    facts: receipt(service, reference, "Attendant", "Visitor", "received"),
  },
};

export const checkInQueue = {
  data,
  options: {
    self_check_in: "Admit without staff confirmation",
    defer_turn: "Allow moving back",
    retry_arrival: "Connection drops on check-in",
  },
  resolveLink: ({ screen, data, option, address }) => {
    if (screen.id === "check_in" && address && option === "retry_arrival" && !data.arrival_failed) {
      return { data: { ...data, arrival_failed: "yes" }, inspect: "error" };
    }
  },
  steps: (_data, option) => {
    const admittedBy = option === "self_check_in" ? "Visitor" : "Reception";
    const admitted = waiting("12", admittedBy, waitHere);
    return {
      check_in: {
        slots: { facts: details },
        next: option === "self_check_in" ? "self_check_in" : "arrival_pending",
      },
      arrival_pending: {
        slots: {
          summary: receipt(
            service,
            reference,
            "Visitor",
            "Reception",
            "waiting",
            "You don't have a place in line yet.",
          ),
        },
        handoff: "arrivals",
      },
      arrivals: { slots: { collection: queue("Arrival sent", "confirm_arrival") } },
      confirm_arrival: {
        slots: { facts: details },
        next: option === "defer_turn" ? "waiting_with_defer" : "waiting",
      },
      waiting: admitted,
      service_queue: { slots: { collection: queue("Ready", "call_turn") } },
      call_turn: {
        slots: {
          facts: facts([
            ["Ticket", reference],
            ["Service", service],
            ["Destination", destination],
          ]),
        },
        next: "called",
      },
      called: {
        settled: true,
        slots: {
          summary: banner(`Go to ${destination}.`),
          facts: receipt(service, reference, "Attendant", "Visitor", "received"),
        },
        handoff: "complete_service",
      },
      complete_service: {
        slots: {
          facts: facts([
            ["Ticket", reference],
            ["Service", service],
            ["Location", destination],
          ]),
          context: note("Mark complete only after the visit has finished."),
        },
        next: "completed",
      },
      completed: complete,
      self_check_in: { slots: { facts: details }, next: "waiting" },
      waiting_with_defer: { ...admitted, next: "defer_turn" },
      defer_turn: {
        slots: {
          facts: facts([
            ["Ticket", reference],
            ["Effect", "You may wait longer."],
          ]),
          actions: actions(["Keep my place", "check", "back"], ["Move back", "clock", "deferred"]),
        },
      },
      deferred: waiting("18", admittedBy, waitHere),
    };
  },
  states: () => ({
    empty: { next: "check_in" },
    waiting: waiting("12", "Reception"),
    error: {
      slots: {
        facts: details,
        context: banner("Couldn't reach the queue. Review this ticket before trying again."),
      },
      next: "check_in",
    },
    refusal: {
      slots: { facts: details, context: { ...note(closed), ...banner(closed) } },
    },
    success: complete,
  }),
} satisfies FlowFixture;
