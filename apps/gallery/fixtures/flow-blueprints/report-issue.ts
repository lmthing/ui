import { banner, facts, field, note, receipt, result, type FlowFixture } from "./frames";

const data = { issue: "Loose cabinet hinge", reporter: "Uma", resolver: "Facilities", reference: "IS-480" };
const evidence = "Kitchen · cabinet 3";
const details = facts([
  ["Issue", data.issue],
  ["Location", evidence],
  ["Reference", data.reference],
]);
const waiting = (summary?: string) =>
  receipt(data.issue, data.reference, data.reporter, data.resolver, "waiting", summary);
const done = {
  slots: {
    highlight: result("Hinge tightened", "Facilities checked that the cabinet opens and closes safely."),
    facts: receipt(data.issue, data.reference, data.resolver, data.reporter, "received"),
  },
};

export const reportIssue = {
  data,
  options: { with_evidence: "Include an evidence step" },
  steps: (_data, option) => ({
    describe: {
      slots: { collection: field("Issue", data.issue) },
      next: option === "with_evidence" ? "add_context" : "submit",
    },
    add_context: { slots: { collection: field("Location or evidence", evidence) }, next: "submit" },
    submit: { slots: { facts: details }, next: "reported" },
    reported: {
      slots: { summary: waiting("The report is waiting for Facilities to review.") },
      next: "queue",
    },
    queue: {
      slots: {
        collection: {
          List: {
            rows: [
              { title: data.issue, meta: evidence, badge: "New", goto: "triage" },
              { title: "Hall light out", meta: "Second-floor landing", badge: "Assigned" },
            ],
          },
          Card: {
            title: data.issue,
            meta: evidence,
            body: "The lower hinge shifts when the cabinet door opens.",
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
  states: {
    empty: { next: "describe" },
    waiting: { slots: { summary: waiting() } },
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
  },
} satisfies FlowFixture;
