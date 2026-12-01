import { actions, banner, facts, field, note, receipt, result, type FlowFixture } from "./frames";

const data = { request: "Equipment loan", requester: "Kai", approver: "Priya", reference: "RQ-412" };
const details = facts([
  ["Requested by", data.requester],
  ["Request", data.request],
  ["Reference", data.reference],
]);
const decline = {
  slots: {
    facts: details,
    context: note("The equipment is already reserved. Ask for a different date."),
  },
};
const waiting = (summary?: string) =>
  receipt(data.request, data.reference, data.requester, data.approver, "waiting", summary);
const done = {
  slots: {
    highlight: result("You can collect the kit", "Pick it up from the equipment desk on Thursday."),
    facts: receipt(data.request, data.reference, data.approver, data.requester, "received"),
  },
};

export const requestApprove = {
  data,
  steps: () => ({
    draft: { slots: { collection: field("Request", data.request) }, next: "pending" },
    pending: { slots: { summary: waiting("Priya will review your request.") }, next: "inbox" },
    inbox: {
      slots: {
        collection: {
          List: {
            rows: [
              { title: data.request, meta: `${data.requester} · ${data.reference}`, goto: "review" },
              { title: "Shift change", meta: "Ren · Already decided" },
            ],
          },
          Card: {
            title: data.request,
            meta: `From ${data.requester} · ${data.reference}`,
            body: "Borrow the shared kit for Thursday’s site visit.",
            goto: "review",
          },
        },
      },
    },
    review: {
      slots: {
        facts: details,
        actions: actions(["Approve request", "check", "approve"], ["Decline request", "close", "reason"]),
      },
    },
    approve: { slots: { facts: details }, next: "approved" },
    reason: {
      slots: { facts: details, collection: field("Reason", "The kit is already reserved.") },
      next: "rejected",
    },
    approved: done,
    rejected: decline,
  }),
  states: {
    empty: { next: "draft" },
    waiting: { slots: { summary: waiting() } },
    error: {
      slots: {
        facts: details,
        context: banner("The request changed. Review its latest details before deciding."),
      },
      next: "review",
    },
    refusal: decline,
    success: done,
  },
} satisfies FlowFixture;
