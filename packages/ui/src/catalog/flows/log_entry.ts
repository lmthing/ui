import { prompt } from "../../entry/flow-log_entry.generated";
import type { FlowBlueprint } from "./blueprint";
import { flowDesignGuidance, screenParts } from "./screens";

const { alt, screen, step, facts, error, refusal } = screenParts("huckleberry");
const recorder = step("recorder");
const history = [
  ...alt(
    "List",
    "Show dated rows for a scan-first per-subject ledger, with a short fact when one helps distinguish entries.",
    { arrange: ["rows"], detail: ["full"], lead: ["icon"], trail: ["none"] },
    "huckleberry",
    "strava_record",
  ),
  ...alt(
    "Timeline",
    "Use history styling when the sequence of a few dated observations matters more than drilling into each row.",
    { detail: ["full"] },
    "planta",
    "huckleberry",
  ),
];
const entries = alt(
  "List",
  "Open queried history entries in text rows, including a single entry; retain each record press without requiring dates or icons.",
  { arrange: ["rows"], lead: ["none"], trail: ["chevron"], detail: ["full"] },
  "huckleberry",
  "strava_record",
);
const capture = alt(
  "Field",
  "Ask for one missing occurrence time, measurement or optional note with a persistent label.",
  { detail: ["full"] },
  "planta",
  "huckleberry",
  "strava",
);
const historyActions = alt(
  "Actions",
  "Group new capture with a separate action to read the latest entry or correct it if writable.",
  { arrange: ["grid"] },
  "planta_quick",
  "huckleberry",
  "strava",
);
const empty = screen(
  "list",
  "{subject} · history",
  {
    highlight: alt(
      "Empty",
      "Use a scoped first-entry prompt when this subject has no settled history.",
      {},
      "hig",
    ),
  },
  "Log an entry",
);
const pendingNote = alt(
  "Note",
  "Keep pending feedback beside the draft facts while storage settles; distinguish an unsaved entry from an unchanged original.",
  { tone: ["neutral"] },
  "strava_record",
  "hig",
);
function waiting(title: string, status: string) {
  const frame = screen("detail", title, { facts, summary: pendingNote }, "Check save");
  return { ...frame, copy: { ...frame.copy, waiting: status } };
}
const saving = waiting("Saving {entry_kind}", "Saving {entry_kind} for {subject}. It isn't in history yet.");
const savingCorrection = waiting(
  "Updating {entry_kind}",
  "The original entry stays unchanged until this correction is saved.",
);
const saved = screen(
  "success",
  "Logged {entry_kind}",
  {
    summary: [
      ...alt(
        "Stats",
        "Use a count only when a real settled total in a named period answers the job; never substitute it for the new entry.",
        { arrange: ["rows"] },
        "huckleberry",
      ),
      ...alt(
        "Note",
        "For a sparse journal, point to the saved entry's date scope without introducing an aggregate.",
        { tone: ["neutral"] },
        "planta",
        "hig",
      ),
    ],
  },
  "View history",
  "count_up",
);

export const logEntry: FlowBlueprint<"log_entry"> = {
  ...prompt,
  id: "log_entry",
  title: "Log an entry",
  roles: ["recorder"],
  references: {
    planta: {
      app: "Planta",
      url: "https://getplanta.com/article/progressevent",
      observation: "A plant's journal collects observations and optional notes or photos over time.",
    },
    planta_quick: {
      app: "Planta",
      url: "https://getplanta.com/discover/getstartedwithplanta",
      observation: "A known care task can be marked done without filling out the plant's journal.",
    },
    huckleberry: {
      app: "Huckleberry",
      url: "https://huckleberrycare.com/blog/activities-tracking",
      observation:
        "Activity tiles allow a simple occurrence, with notes, editable logs and list or period views afterward.",
    },
    strava: {
      app: "Strava",
      url: "https://support.strava.com/en-us/articles/15402188-how-do-i-upload-a-manual-activity-to-strava",
      observation:
        "Manual entries collect sport and occurrence facts; mobile allows edits to some fields after saving.",
    },
    strava_record: {
      app: "Strava",
      url: "https://support.strava.com/en-us/articles/15402137-how-do-i-record-an-activity-on-strava",
      observation: "The saved activity reaches the feed before all of its synced details are ready.",
    },
    hig: {
      app: "Apple HIG",
      url: flowDesignGuidance.hig,
      observation: "Place accessible feedback near its subject and distinguish completion from failure.",
    },
  },
  steps: {
    history: recorder(
      "list",
      "{subject} · history",
      { collection: entries, related: history, actions: historyActions },
      "Log an entry",
    ),
    subject_fact: recorder(
      "form",
      "Set {subject_field}",
      {
        collection: alt(
          "Field",
          "Collect an explicit date and time with offset for the named subject field, even for quick logging; show its label and zone instead of inferring it from history.",
          { detail: ["full"] },
          "strava",
          "huckleberry",
        ),
        facts,
      },
      "Save entry and time",
    ),
    subject_updated: recorder(
      "detail",
      "Entry and time saved",
      {
        facts,
        summary: alt(
          "Note",
          "Confirm both the saved occurrence and the same subject's accepted timestamp only after both writes settle; do not predict a next occurrence.",
          { tone: ["neutral"] },
          "strava_record",
          "hig",
        ),
      },
      "View history",
    ),
    last_entry: recorder("detail", "Last {entry_kind}", { facts }),
    draft: recorder("form", "Log {entry_kind}", { collection: capture, facts }, "Save entry"),
    quick_log: recorder("detail", "Log {entry_kind}", { facts }, "Log now"),
    correct_entry: recorder(
      "form",
      "Correct {entry_kind}",
      { collection: capture, facts },
      "Save correction",
    ),
    saving: { role: "recorder", ...saving },
    saving_correction: { role: "recorder", ...savingCorrection },
    saved: { role: "recorder", ...saved },
    corrected: recorder(
      "success",
      "Corrected {entry_kind}",
      {
        summary: alt(
          "Note",
          "Confirm that the existing entry changed, without suggesting another was added.",
          { tone: ["neutral"] },
          "huckleberry",
          "strava",
        ),
      },
      "View history",
    ),
    updated_history: recorder("list", "{subject} · history", {
      collection: entries,
      facts,
      related: history,
    }),
    read_only_history: recorder("list", "{subject} · history", { collection: entries, related: history }),
  },
  states: {
    empty: { ...empty, copy: { ...empty.copy, empty: "No entries for {subject} yet." } },
    waiting: saving,
    error: error("Entry not saved", "Return to draft"),
    refusal: screen(
      "detail",
      "Entry was not accepted",
      refusal("Entry was not accepted").slots,
      "View unchanged history",
    ),
    success: saved,
  },
  options: {
    update_subject: {
      when: "Collect subject_fact before saving, reuse saving and saved for the entry acknowledgement, then saving for update_subject until the subject write settles. Show subject_updated and updated_history with both accepted facts. Correction changes only the existing entry.",
      steps: ["subject_fact", "saving", "saved", "subject_updated", "updated_history"],
    },
    quick_entry: {
      when: "Use instead of the form when subject, kind and occurrence are already known and nothing else is required.",
      steps: ["quick_log"],
    },
    correction: {
      when: "Offer a separate edit path only when the recorder may update an existing entry in place.",
      steps: ["correct_entry", "saving_correction", "corrected"],
    },
  },
};
