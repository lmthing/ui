import { banner, facts, field, note, receipt, result, type FlowFixture } from "./frames";

const data = {
  issue: "Loose cabinet hinge",
  reporter: "Uma",
  resolver: "Facilities",
  reference: "IS-480",
  location: "Kitchen · cabinet 3",
};
const evidence = data.location;
const symptom = "Lower hinge shifts when opened";
const details = facts([
  ["Issue", data.issue],
  ["Location", evidence],
  ["Symptom", symptom],
  ["Reference", data.reference],
]);
const waiting = (summary?: string) =>
  receipt(data.issue, data.reference, data.reporter, data.resolver, "waiting", summary);
const done = {
  settled: true,
  slots: {
    highlight: result(
      "Hinge tightened",
      "Facilities checked that the cabinet opens and closes safely.",
      "wrench",
    ),
    facts: receipt(data.issue, data.reference, data.resolver, data.reporter, "received", evidence),
  },
};

export const reportIssue = {
  data,
  options: { with_evidence: "Include an evidence step", retry_send: "Connection drops on send" },
  resolveLink: ({ screen, data, option }) => {
    if (screen.id === "submit" && option === "retry_send" && !data.send_failed)
      return { data: { ...data, send_failed: "yes" }, inspect: "error" };
  },
  steps: (_data, option) => ({
    describe: {
      slots: { collection: field("Issue", data.issue) },
      next: option === "with_evidence" ? "add_context" : "submit",
    },
    add_context: { slots: { collection: field("Location or evidence", evidence) }, next: "submit" },
    submit: { slots: { facts: details }, next: "reported" },
    reported: {
      slots: {
        facts: facts([["Symptom", symptom]]),
        summary: waiting(`${evidence}. Waiting for Facilities to review.`),
      },
      handoff: "queue",
    },
    queue: {
      slots: {
        collection: {
          List: {
            rows: [
              { title: data.issue, meta: `${evidence} · New`, goto: "triage" },
              { title: "Hall light out", meta: "Second-floor landing · Assigned", trail: "none" },
            ],
          },
          Card: {
            title: data.issue,
            meta: evidence,
            body: `${symptom}.`,
            badge: "New",
            goto: "triage",
          },
        },
      },
    },
    triage: { slots: { facts: details }, next: "finish" },
    finish: {
      slots: { collection: field("Resolution", "Hinge tightened and tested."), facts: details },
      next: "resolved",
    },
    resolved: done,
  }),
  states: () => ({
    empty: { next: "describe" },
    waiting: { slots: { facts: facts([["Symptom", symptom]]), summary: waiting() } },
    error: {
      slots: { facts: details, context: banner("The connection dropped. Your draft is still here.") },
      next: "submit",
    },
    refusal: {
      slots: {
        facts: details,
        context: note(
          "Facilities couldn't verify this issue. Check the location before sending a new report.",
        ),
      },
    },
    success: done,
  }),
} satisfies FlowFixture;
