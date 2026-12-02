import { flowBlueprints } from "@lmthing/ui/catalog";
import { banner, facts, field, fillCopy, note, type FlowFixture } from "./frames";

const data = {
  activity: "Midday walk",
  subject: "Clover",
  sender: "Maya",
  reader: "Jules",
  reference: "W-204",
  update_title: "Midday walk recap",
  draft: "Clover drank water after the walk.",
};
const time = "1 Dec · 12:30";
const activityCaption = `${data.subject} · ${data.activity} · ${time}`;
const duration = "30 min";
const activity = facts([
  ["Dog", data.subject],
  ["Walker", data.sender],
  ["Recipient", data.reader],
  ["Started", time],
  ["Duration", duration],
]);
const review = facts([
  ["Recipient", data.reader],
  ["Started", time],
  ["Duration", duration],
  ["Reference", data.reference],
]);
const detail = facts([
  ["From", data.sender],
  ["Started", time],
  ["Duration", duration],
  ["Reference", data.reference],
]);
const waiting = note(fillCopy(flowBlueprints.get("send_update")!.states.waiting.copy.waiting, data));
const waitingFrame = { caption: activityCaption, slots: { summary: waiting, facts: activity } };
const shared = {
  settled: true,
  slots: {
    highlight: {
      Success: {
        title: `Available to ${data.reader}`,
        sub: `It’s in ${data.subject}’s updates.`,
        icon: "mail",
        outcome: "done",
        subject: data.update_title,
        receipt: data.reference,
      },
    },
  },
};

export const sendUpdate = {
  data,
  options: { completion_digest: "Share a recap on completion", retry_send: "Connection drops on share" },
  resolveLink: ({ screen, data, option, get }) => {
    if (screen.id === "draft") {
      const value = get("draft/collection/field");
      if (typeof value === "string") return { data: { ...data, draft: value.trim() } };
    }
    if (screen.id === "review" && option === "retry_send" && !data.send_failed)
      return { data: { ...data, send_failed: "yes" }, inspect: "error" };
  },
  steps: ({ draft = data.draft }, option) => {
    const digest = option === "completion_digest";
    const recap = digest ? "One walk completed, with a water break afterward." : draft;
    return {
      activity: {
        slots: {
          facts: digest
            ? facts([
                ["Dog", data.subject],
                ["Walker", data.sender],
                ["Started", time],
                ["Recap for", data.reader],
              ])
            : activity,
        },
        next: digest ? "digest_wait" : "draft",
      },
      draft: {
        caption: `${data.subject} · ${time}`,
        slots: {
          summary: note(`Only ${data.reader} will get this recap.`),
          collection: field("Walker note (optional)", draft),
        },
        next: "review",
      },
      review: {
        caption: data.update_title,
        slots: { summary: note(draft || "No walker note added."), facts: review },
        next: "shared",
      },
      digest_wait: { ...waitingFrame, next: "shared" },
      shared: { ...shared, handoff: "inbox" },
      inbox: {
        slots: {
          collection: {
            List: {
              rows: [{ title: data.update_title, meta: `${data.sender} · ${time}`, goto: "read" }],
            },
            Card: {
              title: data.update_title,
              meta: `${data.sender} · ${time}`,
              body: recap || "30-minute walk completed.",
              goto: "read",
            },
          },
        },
      },
      read: {
        caption: data.subject,
        slots: { summary: note(recap || "No walker note was shared."), facts: detail },
      },
      access_closed: {
        slots: { context: note("This update can’t be opened from your account.") },
      },
    };
  },
  states: ({ draft = data.draft }) => ({
    empty: {},
    waiting: waitingFrame,
    error: {
      slots: {
        facts: facts([
          ["Recap", data.update_title],
          ["Reference", data.reference],
          ...(draft ? [["Walker note", draft] as const] : []),
        ]),
        context: banner("The connection dropped. Your draft is still here."),
      },
      next: "review",
    },
    refusal: {
      slots: {
        facts: facts([
          ["Reference", data.reference],
          ["Shared with", "No one"],
        ]),
        context: note("This account doesn’t have permission to share the recap."),
      },
    },
    success: shared,
  }),
} satisfies FlowFixture;
