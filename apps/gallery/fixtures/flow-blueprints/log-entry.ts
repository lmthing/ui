import { flowBlueprints } from "@lmthing/ui/catalog";
import { actions, banner, facts, fillCopy, note, type FlowFixture, type PreviewData } from "./frames";

const { steps, states } = flowBlueprints.list.find((flow) => flow.id === "log_entry")!;
const data = { subject: "Kitchen fern", entry_kind: "watering" };
const newEntry = { title: "Watered", date: "30 Nov", time: "09:20", note: "", icon: "drop" };
const earlier = [
  { title: "Watered", date: "26 Nov", time: "08:40", note: "Soil dry at the surface", icon: "drop" },
  { title: "Soil checked", date: "23 Nov", time: "17:10", note: "", icon: "leaf" },
];

function entryDetails(sample: PreviewData, includeNote = false) {
  const base = sample.operation === "correct_entry" ? earlier[0]! : newEntry;
  const savedNote =
    (sample.operation === "quick_log" ? "" : sample[`${sample.operation ?? "draft"}_note`]) ?? base.note;
  return {
    entry: { ...base, note: savedNote },
    facts: facts([
      ["Plant", sample.subject!],
      ["Occurred", `${base.date} 2026 · ${base.time}`],
      ...(includeNote && savedNote ? ([["Note", savedNote]] as const) : []),
    ]),
  };
}

const latestEntry = (entry: typeof newEntry) => ({
  List: {
    rows: [{ title: `${entry.title} details`, meta: `${entry.date} at ${entry.time}`, goto: "last_entry" }],
  },
});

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
    caption: `${sample.subject} · ${entry.date} 2026 · ${entry.time}`,
    settled: true,
    next: "updated_history",
    slots: {
      summary: corrected
        ? note("The original entry was updated.")
        : {
            ...note("Find this entry in the November 2026 care history."),
            Stats: {
              period: "November 2026",
              tiles: [{ label: "Care entries", value: String(earlier.length + 1) }],
            },
          },
    },
  };
}

const fieldKey = (id: string) => `${id}/collection/field`;
const draft = (id: "draft" | "correct_entry", sample: PreviewData, invalid: boolean) => {
  const { entry, facts } = entryDetails({ ...sample, operation: id });
  return {
    caption: sample.subject!,
    hideActions: invalid,
    slots: {
      collection: {
        Field: {
          label: "Note (optional)",
          hint: "Up to 40 characters.",
          ...(entry.note ? { value: entry.note } : {}),
        },
      },
      facts,
    },
    next: id === "correct_entry" ? "saving_correction" : "saving",
  };
};

const waiting = (sample: PreviewData, corrected = false) => ({
  slots: {
    summary: note(
      fillCopy(corrected ? steps.saving_correction!.copy.waiting! : states.waiting.copy.waiting, sample),
    ),
    facts: entryDetails(corrected ? { ...sample, operation: "correct_entry" } : sample, true).facts,
  },
  next: corrected ? "corrected" : "saved",
});

export const logEntry = {
  data,
  options: {
    quick_entry: "Quick log without a note",
    correction: "Allow a correction",
    retry_save: "Connection drops on save",
    write_refused: "Plant becomes read-only",
  },
  liveKey: (id) => `${fieldKey(id)}/$error`,
  resolveLink: ({ screen, data, address, option, get }) => {
    if (!address) return;
    switch (screen.id) {
      case "draft":
      case "quick_log":
      case "correct_entry": {
        const value = get(fieldKey(screen.id));
        const sample = {
          ...data,
          operation: screen.id,
          ...(typeof value === "string" ? { [`${screen.id}_note`]: value.trim() } : {}),
        };
        if (option === "retry_save" && !data.save_failed) {
          const failed = { ...sample, save_failed: "yes" };
          return { data: failed, inspect: "error", copy: failed };
        }
        return { data: sample };
      }
      case "saving":
        if (option === "write_refused") return { inspect: "refusal", copy: data };
        return {
          data: {
            ...data,
            accepted_operation: data.operation!,
            accepted_note: entryDetails(data, true).entry.note,
          },
        };
      case "saving_correction":
        return {
          data: {
            ...data,
            accepted_operation: data.operation!,
            accepted_note: entryDetails(data, true).entry.note,
          },
        };
    }
  },
  steps: (sample, option, invalid) => {
    const corrected = sample.operation === "correct_entry";
    const latest = entryDetails(sample, true);
    const accepted = entryDetails(
      sample.accepted_operation
        ? {
            subject: sample.subject!,
            operation: sample.accepted_operation,
            [`${sample.accepted_operation}_note`]: sample.accepted_note!,
          }
        : { subject: sample.subject!, operation: "correct_entry" },
      true,
    );
    const logTarget = option === "quick_entry" ? "quick_log" : "draft";
    return {
      history: {
        caption: "Recent care · November 2026",
        slots: {
          collection: latestEntry(accepted.entry),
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
        slots: {
          facts: accepted.facts,
        },
      },
      draft: draft("draft", sample, Boolean(invalid)),
      quick_log: {
        caption: sample.subject!,
        slots: { facts: entryDetails({ ...sample, operation: "quick_log" }).facts },
        next: "saving",
      },
      correct_entry: draft("correct_entry", sample, Boolean(invalid)),
      saving: waiting(sample),
      saving_correction: waiting(sample, true),
      saved: confirmation(sample),
      corrected: confirmation(sample, true),
      updated_history: {
        caption: "Recent care · November 2026",
        settled: true,
        slots: {
          facts: facts([
            ["Status", "Saved"],
            ...(latest.entry.note ? [["Note", latest.entry.note] as const] : []),
          ]),
          collection: latestEntry(latest.entry),
          related: history([latest.entry, ...(corrected ? earlier.slice(1) : earlier)]),
        },
      },
      read_only_history: {
        caption: "Recent care · Read-only",
        settled: true,
        slots: { collection: latestEntry(accepted.entry), related: history(earlier) },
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
