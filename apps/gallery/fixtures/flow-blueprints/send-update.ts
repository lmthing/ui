import { banner, facts, field, fillCopy, note, receipt, result, type FlowFixture } from "./frames";

const data = {
  activity: "Midday walk",
  subject: "Clover",
  sender: "Maya",
  reader: "Jules",
  reference: "W-204",
  update_title: "Midday walk recap",
  digest_label: "The daily recap",
  draft: "Clover drank water after the walk.",
};
const time = "1 Dec · 12:30";
const duration = "30 min";
const activity = facts([
  ["Dog", data.subject],
  ["Walker", data.sender],
  ["Shared with", data.reader],
  ["Started", time],
  ["Duration", duration],
]);
const review = facts([
  ["Shared with", data.reader],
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
const waiting = note(
  fillCopy("{digest_label} will share when {activity} ends, if there is activity to include.", data),
);
const shared = {
  settled: true,
  slots: {
    highlight: result("Available to Jules", "Jules can find this recap in Clover’s updates.", "mail"),
    facts: receipt(data.update_title, data.reference, data.sender, data.reader, "received"),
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
      digest_wait: { slots: { summary: waiting }, next: "shared" },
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
    waiting: { slots: { summary: waiting } },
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
