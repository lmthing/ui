import { prompt } from "../../entry/flow-send_update.generated";
import type { FlowBlueprint } from "./blueprint";
import { flowDesignGuidance, screenParts } from "./screens";

const { alt, step, screen, facts, field, error, refusal } = screenParts("rover");
const sender = step("sender");
const reader = step("reader");
const inbox = [
  ...alt(
    "List",
    "Use date-ordered rows with sender and time when readers scan several short updates in a feed or inbox.",
    { arrange: ["rows"], lead: ["none"], trail: ["chevron"] },
    "brightwheel_feed",
    "jobber",
  ),
  ...alt(
    "Card",
    "Spotlight one update when its brief recap matters more than scanning history; only use cover with a shareable photo.",
    { media: ["none", "cover"], detail: ["full"] },
    "rover",
    "jobber",
    "brightwheel_feed",
  ),
];
const recap = alt(
  "Note",
  "Keep a short narrative recap beside the named facts; show only information this audience may read.",
  { tone: ["neutral"], media: ["none"] },
  "rover",
  "jobber",
);
const waiting = "{reader} opted in. The recap shares only eligible entries when this activity ends.";
const digestContext = alt(
  "Note",
  "Name the real completion trigger and say what must be present for the opted-in digest to send.",
  { tone: ["neutral"], media: ["none"] },
  "brightwheel",
);
// Publication is not recipient acknowledgement, so neither this screen nor the reader plays record_arrive.
const shared = screen("success", "Update shared", {
  highlight: alt(
    "Success",
    "Name who can find the recap and show its subject and reference after publication, not a read receipt.",
    { detail: ["full"] },
    "rover",
    "hig",
  ),
});

export const sendUpdate: FlowBlueprint<"send_update"> = {
  ...prompt,
  id: "send_update",
  title: "Send and read an update",
  roles: ["sender", "reader"],
  references: {
    rover: {
      app: "Rover",
      url: "https://support.rover.com/hc/en-us/articles/211573246-What-are-Rover-Cards-and-how-do-I-send-them",
      observation:
        "Caregivers review a service recap and add an optional note before sharing it with a client.",
    },
    brightwheel: {
      app: "Brightwheel",
      url: "https://help.mybrightwheel.com/en/articles/1380998-send-a-log-of-student-daily-activities-to-families",
      observation:
        "Staff can send a dated activity summary manually, or checkout can send it to opted-in contacts.",
    },
    brightwheel_feed: {
      app: "Brightwheel",
      url: "https://help.mybrightwheel.com/en/articles/942392-view-your-child-s-activity-feed",
      observation: "Guardians can scan shared events and media in the activity feed.",
    },
    jobber: {
      app: "Jobber",
      url: "https://help.getjobber.com/en/articles/notes-and-attachments/",
      observation: "A teammate can open a note from a mention or revisit it on the associated work record.",
    },
    hig: {
      app: "Apple HIG",
      url: flowDesignGuidance.hig,
      observation:
        "Keep feedback close to the action and distinguish a completed share from a recoverable failure.",
    },
  },
  steps: {
    activity: sender("detail", "{activity}", { facts }, "Continue"),
    draft: sender(
      "form",
      "Write an update",
      {
        summary: alt("Note", "Name the audience before the sender edits a note.", { media: ["none"] }),
        collection: field,
      },
      "Review update",
    ),
    review: sender("detail", "Review update", { summary: recap, facts }, "Share with {reader}"),
    digest_wait: sender(
      "detail",
      "Daily recap not shared yet",
      { summary: digestContext, facts },
      "Record completion",
    ),
    shared: { role: "sender", ...shared },
    inbox: reader("list", "{subject}’s updates", { collection: inbox }),
    read: reader("detail", "{update_title}", { summary: recap, facts }),
    access_closed: reader("detail", "Update unavailable", {
      context: alt(
        "Note",
        "Use an access-neutral explanation without naming the private record or hinting at its contents.",
        { tone: ["neutral"], media: ["none"] },
        "brightwheel_feed",
        "jobber",
      ),
    }),
  },
  states: {
    empty: {
      ...screen("list", "Updates", {
        highlight: alt(
          "Empty",
          "Explain that no updates have been shared in this scope.",
          {},
          "brightwheel_feed",
        ),
      }),
      copy: { title: "Updates", empty: "No updates have been shared here yet." },
    },
    waiting: {
      ...screen("detail", "Daily recap not shared yet", { summary: digestContext, facts }),
      copy: { title: "Daily recap not shared yet", waiting },
    },
    error: error("Update not shared", "Review draft"),
    refusal: refusal("Sharing not allowed"),
    success: shared,
  },
  options: {
    completion_digest: {
      when: "Use instead of draft and review when a settled completion event publishes eligible entries to opted-in readers.",
      steps: ["digest_wait"],
    },
  },
};
