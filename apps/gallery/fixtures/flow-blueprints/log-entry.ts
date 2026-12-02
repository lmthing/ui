import { fieldTimeLine, flowBlueprints, isoDateTime } from "@lmthing/ui/catalog";
import { actions, banner, facts, fillCopy, note, type FlowFixture, type PreviewData } from "./frames";

const { steps, states } = flowBlueprints.list.find((flow) => flow.id === "log_entry")!;
const data = {
  subject: "Kitchen fern",
  entry_kind: "watering",
  subject_field: "Last watered",
  subject_time: "2026-11-30T09:20:00Z",
  accepted_time: "2026-11-26T08:40:00Z",
};
const updatesSubject = (option: string) => option.startsWith("update_subject");
const subjectFacts = (sample: PreviewData, accepted = false) =>
  facts([
    ["Plant", sample.subject!],
    ["Occurred", "30 Nov 2026 · 09:20 GMT"],
    [
      sample.subject_field!,
      fieldTimeLine(accepted ? sample.subject_time! : sample.accepted_time!, "text", "en-GB"),
    ],
    ...(!accepted ? [["Requested time", fieldTimeLine(sample.subject_time!, "text", "en-GB")] as const] : []),
    ...(sample.draft_note ? [["Note", sample.draft_note] as const] : []),
  ]);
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
      ["Occurred", `${base.date} 2026 · ${base.time} GMT`],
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

const waiting = (sample: PreviewData, corrected = false) =>
  sample.subject_pending && !corrected
    ? {
        copy: { title: "Updating {subject_field}", primaryAction: "Check update" },
        slots: {
          facts: subjectFacts(sample),
          summary: note("The entry is saved. The plant's last-watered time has not been updated yet."),
        },
        next: "subject_updated",
      }
    : {
        slots: {
          summary: note(
            fillCopy(
              corrected ? steps.saving_correction!.copy.waiting! : states.waiting.copy.waiting,
              sample,
            ),
          ),
          facts:
            sample.subject_requested && !corrected
              ? subjectFacts(sample)
              : entryDetails(corrected ? { ...sample, operation: "correct_entry" } : sample, true).facts,
        },
        next: corrected ? "corrected" : "saved",
      };

export const logEntry = {
  data,
  options: {
    update_subject: "Log and update last watered",
    update_subject_quick: "Quick log and update last watered",
    update_subject_retry: "Subject update connection failure",
    update_subject_refused: "Subject update refused",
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
      case "subject_fact": {
        const field = fieldKey("subject_fact");
        const value = String(get(field + "/$draft") ?? get(field) ?? data.subject_time);
        const sample = { ...data, subject_time: value };
        if (
          get(field + "/$error") ||
          !isoDateTime.safeParse(value).success ||
          !/(Z|[+-]\d{2}:\d{2})$/.test(value)
        ) {
          const issue = "Enter a real date and time with Z or a UTC offset.";
          return {
            inspect: "error",
            copy: { ...sample, issue, retry_step: "subject_fact" },
            fieldError: { address: field, message: issue },
          };
        }
        return { data: { ...sample, subject_requested: "yes" } };
      }
      case "saved":
        if (updatesSubject(option)) return { data: { ...data, subject_pending: "yes" } };
        break;
      case "saving":
        if (data.subject_pending) {
          if (option === "update_subject_retry" && !data.subject_failed) {
            const sample = { ...data, subject_failed: "yes" };
            return { data: sample, inspect: "error", copy: sample };
          }
          if (option === "update_subject_refused") return { inspect: "refusal", copy: data };
          return { data: { ...data, subject_pending: "", subject_accepted: "yes" } };
        }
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
    const update = updatesSubject(option);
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
    const logTarget = option === "quick_entry" || option === "update_subject_quick" ? "quick_log" : "draft";
    return {
      subject_fact: {
        caption: sample.subject!,
        slots: {
          collection: {
            Field: {
              label: sample.subject_field,
              value: sample.subject_time,
              hint: "Date and time with zone, e.g. 2026-11-30T09:20:00Z",
            },
          },
          facts: entryDetails(sample, true).facts,
        },
        next: "saving",
      },
      subject_updated: {
        settled: true,
        slots: {
          facts: subjectFacts(sample, true),
          summary: note("The entry and this plant's last-watered time are saved. No reminder was changed."),
        },
        next: "updated_history",
      },
      history: {
        caption: "Recent care · November 2026",
        slots: {
          collection: latestEntry(accepted.entry),
          related: history(earlier),
          actions: actions(
            ["Log an entry", "drop", logTarget],
            option === "correction" || update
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
      draft: {
        ...draft("draft", sample, Boolean(invalid)),
        ...(update ? { copy: { primaryAction: "Continue" }, next: "subject_fact" } : {}),
      },
      quick_log: {
        caption: sample.subject!,
        slots: { facts: entryDetails({ ...sample, operation: "quick_log" }).facts },
        next: update ? "subject_fact" : "saving",
      },
      correct_entry: draft("correct_entry", sample, Boolean(invalid)),
      saving: waiting(sample),
      saving_correction: waiting(sample, true),
      saved: {
        ...confirmation(sample),
        ...(update
          ? {
              copy: { primaryAction: "Update {subject_field}" },
              next: "saving",
              slots: {
                summary: {
                  ...confirmation(sample).slots.summary,
                  ...note("The entry is saved. The plant's last-watered time is still unchanged."),
                },
              },
            }
          : {}),
      },
      corrected: confirmation(sample, true),
      updated_history: {
        caption: "Recent care · November 2026",
        settled: true,
        slots: {
          facts:
            sample.subject_accepted && !corrected
              ? subjectFacts(sample, true)
              : facts([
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
        slots: {
          collection: latestEntry(accepted.entry),
          related: history(sample.subject_pending ? [accepted.entry, ...earlier] : earlier),
        },
      },
    };
  },
  states: (sample) => ({
    empty: { next: "draft" },
    waiting: waiting(sample),
    error: {
      ...(sample.subject_pending || sample.retry_step
        ? {
            copy: {
              title: sample.subject_pending ? "Subject time not updated" : "Check subject time",
              primaryAction: sample.subject_pending ? "Check update" : "Return to time",
            },
          }
        : {}),
      slots: {
        facts:
          sample.subject_requested || sample.subject_pending
            ? subjectFacts(sample)
            : entryDetails(sample, true).facts,
        context: banner(
          sample.issue ??
            (sample.subject_pending
              ? "Connection lost. The entry is saved; the accepted subject time is unchanged."
              : "Connection lost. Your draft is still here."),
        ),
      },
      next: sample.subject_pending ? "saving" : (sample.retry_step ?? "draft"),
    },
    refusal: {
      ...(sample.subject_pending
        ? {
            copy: { title: "Subject update refused", primaryAction: "View saved entry" },
          }
        : {}),
      slots: {
        facts:
          sample.subject_requested || sample.subject_pending
            ? subjectFacts(sample)
            : entryDetails(sample).facts,
        context: note(
          sample.subject_pending
            ? "The entry is saved, but this plant is now read-only. Its accepted time is unchanged."
            : "This plant is now read-only. Nothing was added to its history.",
        ),
      },
      next: "read_only_history",
    },
    success: confirmation(sample),
  }),
} satisfies FlowFixture;
