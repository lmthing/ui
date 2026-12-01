import { flowBlueprints } from "@lmthing/ui/catalog";
import { actions, banner, facts, fillCopy, note, result, type FlowFixture, type PreviewData } from "./frames";

const states = flowBlueprints.get("log_entry")!.states;
const data = { subject: "Kitchen fern", entry_kind: "watering" };
const newEntry = { title: "Watered", date: "30 Nov", time: "09:20", note: "", icon: "drop" };
const earlier = [
  { title: "Watered", date: "26 Nov", time: "08:40", note: "Soil dry at the surface", icon: "drop" },
  { title: "Soil checked", date: "23 Nov", time: "17:10", note: "", icon: "leaf" },
];

function entryDetails(sample: PreviewData, includeNote = false) {
  const base = sample.operation === "correct_entry" ? earlier[0]! : newEntry;
  const savedNote = sample.draft_note ?? base.note;
  return {
    entry: { ...base, note: savedNote },
    facts: facts([
      ["Plant", sample.subject!],
      ["Occurred", `${base.date} 2026 · ${base.time}`],
      ...(includeNote && savedNote ? ([["Note", savedNote]] as const) : []),
    ]),
  };
}

function history(entries: readonly (typeof newEntry)[]) {
  return {
    List: {
      rows: entries.map(({ title, date, time, icon }) => ({ title, meta: `${date} · ${time}`, icon })),
    },
    Timeline: {
      style: "history",
      items: entries.map(({ title, date, time }) => ({ title, time: date, meta: time })),
    },
  };
}

function confirmation(sample: PreviewData, corrected = false) {
  const { entry } = entryDetails({ ...sample, operation: corrected ? "correct_entry" : "draft" });
  return {
    settled: true,
    next: "updated_history",
    slots: {
      highlight: result(
        corrected ? "Watering corrected" : "Watering logged",
        `${entry.date} 2026 · ${entry.time}`,
        "drop",
      ),
      ...(!corrected && {
        summary: {
          ...note("Find this entry in November 2026."),
          Stats: {
            period: "November 2026",
            tiles: [{ label: "Care entries", value: String(earlier.length + 1) }],
          },
        },
      }),
    },
  };
}

const draft = (id: string, sample: PreviewData) => {
  const { entry, facts } = entryDetails({ ...sample, operation: id });
  return {
    caption: sample.subject!,
    slots: {
      collection: { Field: { label: "Note (optional)", ...(entry.note ? { value: entry.note } : {}) } },
      facts,
    },
    next: "saving",
  };
};

const waiting = (sample: PreviewData) => ({
  slots: {
    summary: note(fillCopy(states.waiting.copy.waiting, sample)),
    facts: entryDetails(sample, true).facts,
  },
  next: sample.operation === "correct_entry" ? "corrected" : "saved",
});

export const logEntry = {
  data,
  options: {
    quick_entry: "Quick log without a note",
    correction: "Allow a correction",
    retry_save: "Connection drops on save",
    write_refused: "Plant becomes read-only",
  },
  resolveLink: ({ screen, data, address, option, get }) => {
    if (!address) return;
    switch (screen.id) {
      case "draft":
      case "quick_log":
      case "correct_entry": {
        const value = get(`${screen.id}/collection/field`);
        const sample = {
          ...data,
          operation: screen.id,
          ...(typeof value === "string" ? { draft_note: value.trim().slice(0, 40) } : {}),
        };
        if (option === "retry_save" && !data.save_failed) {
          const failed = { ...sample, save_failed: "yes" };
          return { data: failed, inspect: "error", copy: failed };
        }
        return { data: sample };
      }
      case "saving":
        if (option === "write_refused") return { inspect: "refusal", copy: data };
    }
  },
  steps: (sample, option) => {
    const corrected = sample.operation === "correct_entry";
    const latest = entryDetails(sample, true);
    const logTarget = option === "quick_entry" ? "quick_log" : "draft";
    return {
      history: {
        caption: "Recent care · November 2026",
        slots: {
          related: history(earlier),
          actions: actions(
            ["Log an entry", "drop", logTarget],
            option === "correction"
              ? ["Edit last entry", "edit", "correct_entry"]
              : ["Last entry", "clock", "last_entry"],
          ),
        },
      },
      last_entry: {
        slots: { facts: entryDetails({ subject: sample.subject!, operation: "correct_entry" }, true).facts },
      },
      draft: draft("draft", sample),
      quick_log: {
        caption: sample.subject!,
        slots: { facts: entryDetails({ ...sample, operation: "quick_log" }).facts },
        next: "saving",
      },
      correct_entry: draft("correct_entry", sample),
      saving: waiting(sample),
      saved: confirmation(sample),
      corrected: confirmation(sample, true),
      updated_history: {
        caption: "Recent care · November 2026",
        settled: true,
        slots: {
          facts: latest.facts,
          related: history([latest.entry, ...(corrected ? earlier.slice(1) : earlier)]),
        },
      },
      read_only_history: {
        caption: "Recent care · Read-only",
        settled: true,
        slots: { related: history(earlier) },
      },
    };
  },
  states: (sample) => ({
    empty: { next: "draft" },
    waiting: waiting(sample),
    error: {
      slots: {
        facts: entryDetails(sample, true).facts,
        context: banner("Connection lost. Your draft is still here."),
      },
      next: "draft",
    },
    refusal: {
      slots: {
        facts: entryDetails(sample).facts,
        context: note("This plant is now read-only. Nothing was added to its history."),
      },
      next: "read_only_history",
    },
    success: confirmation(sample),
  }),
} satisfies FlowFixture;
