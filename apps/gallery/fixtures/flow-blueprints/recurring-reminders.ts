import { clock, isoDate } from "@lmthing/ui/catalog";
import { banner, facts, note, receipt, result, type FlowFixture, type PreviewData } from "./frames";

const sample = {
  subject: "Water the fern",
  interval: "7",
  cadence: "7",
  date: "2026-12-08",
  time: "09:00",
  first_due: "Tue, 8 Dec at 09:00 GMT",
};
const reference = "RM-107";
const choices = [
  { id: "3", label: "Every 3 days", sub: "Moves across weekdays." },
  { id: "7", label: "Every 7 days", sub: "Stays on the same weekday." },
  { id: "14", label: "Every 14 days", sub: "Stays on the same weekday in alternate weeks." },
];
const repeatLine = (days: string) => (days === "1" ? "Every day" : "Every " + days + " days");
const choicesFor = ({ cadence, interval = sample.interval, repeat_only }: PreviewData) =>
  repeat_only
    ? choices.filter(({ id }) => id === repeat_only)
    : cadence === "custom"
      ? [...choices, { id: "custom", label: repeatLine(interval), sub: "Your custom interval." }]
      : choices;
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const dueAt = (date: string, time: string, days = 0, hours = 0) => {
  const due = new Date(date + "T" + time + ":00Z");
  due.setUTCDate(due.getUTCDate() + days);
  due.setUTCHours(due.getUTCHours() + hours);
  return dateFormat.format(due).replace(" ", ", ") + " at " + due.toISOString().slice(11, 16) + " GMT";
};
const delivered = (subject: string) => receipt(subject, reference, "Schedule", "You", "received");
const accepted = (subject: string, summary: string) =>
  receipt(subject, reference, "You", "Schedule", "received", summary);
const input = (label: string, value: string, kind: string, hint?: string) => ({
  Field: { kind, label, value, ...(hint ? { hint } : {}) },
});
const links = (...items: (readonly [title: string, goto: string])[]) => ({
  List: { rows: items.map(([title, goto]) => ({ title, goto })) },
});

const fields = {
  custom_interval: {
    key: "interval",
    valid: (value: string) => /^[1-9][0-9]{0,2}$/.test(value) && Number(value) <= 365,
    error: "Enter a whole number from 1 to 365 days.",
  },
  first_date: {
    key: "date",
    valid: (value: string) =>
      isoDate.safeParse(value).success && value >= sample.date && value <= "2027-12-08",
    error: "Choose a date between 8 Dec 2026 and 8 Dec 2027 for this sample.",
  },
  alert_time: {
    key: "time",
    valid: (value: string) => clock.safeParse(value).success,
    error: "Enter a time for the alert.",
  },
};

function scheduleFacts(
  { subject = sample.subject, interval = sample.interval }: PreviewData,
  firstDue: string,
  anchor: string,
  status?: string,
  dateLabel = "First due",
) {
  return facts([
    ["Activity", subject],
    ["Repeat", repeatLine(interval) + " " + anchor],
    [dateLabel, firstDue],
    ...(status ? [["Device alerts", status] as const] : []),
    ["Reference", reference],
  ]);
}

function scheduled(firstDue: string, subject: string) {
  return {
    settled: true,
    slots: {
      highlight: result("First alert scheduled", firstDue, "calendar"),
      facts: accepted(subject, "No alert has been delivered yet."),
    },
    next: "waiting",
  };
}

export const recurringReminders = {
  data: sample,
  examples: {
    one_item: {
      label: "One available repeat",
      step: "repeat",
      data: { ...sample, repeat_only: "14", cadence: "14", interval: "14" },
      choices: { collection: 2 },
    },
  },
  start: (option) => (option === "view_only" ? "schedule" : "repeat"),
  options: {
    view_only: "View existing schedule and receive",
    completion_based: "Repeat after completion",
    occurrence_controls: "Allow snooze and skip",
    alert_only: "Only send alerts",
    alerts_off: "Device alerts not allowed",
  },
  resolveLink: ({ screen, data, address, goto, option, get }) => {
    if (screen.id === "review" && option === "alerts_off") return { inspect: "refusal", copy: data };
    if (screen.id === "repeat") {
      const scope = "repeat/collection";
      const collection = screen.components.find(({ id }) => id === "collection")!;
      const choices = choicesFor(data);
      const index =
        collection.c === "List"
          ? goto === "repeat"
            ? Number(address.match(/\/r(\d+)(?:\/|$)/)?.[1]) - 1
            : -1
          : collection.c === "Chips"
            ? choices.findIndex((_, index) => get(scope + "/r" + (index + 1)) === true)
            : Number(get(scope + "/$at") ?? -1);
      const id = choices[index]?.id ?? data.cadence!;
      return { data: { ...data, cadence: id, interval: id === "custom" ? data.interval! : id } };
    }
    if (!address || !Object.hasOwn(fields, screen.id)) return;
    const { key, valid, error } = fields[screen.id as keyof typeof fields];
    const field = screen.id + "/collection/field";
    const value = String(get(field + "/$draft") ?? get(field) ?? data[key]);
    if (!valid(value))
      return {
        inspect: "error",
        copy: { ...data, issue: error, retry_step: screen.id },
        fieldError: { address: field, message: error },
      };
    return {
      data: {
        ...data,
        [key]: value,
        ...(key === "interval" ? { cadence: choices.find(({ id }) => id === value)?.id ?? "custom" } : {}),
      },
    };
  },
  steps: (data, option) => {
    const {
      subject = sample.subject,
      interval = sample.interval,
      cadence,
      date = sample.date,
      time = sample.time,
    } = data;
    const completionBased = option === "completion_based";
    const anchor = completionBased ? "after completion" : "from the first due date";
    const firstDue = dueAt(date, time);
    const lateBy = completionBased ? 1 : 0;
    const finished = dueAt(date, time, lateBy);
    const nextDue = dueAt(date, time, Number(interval) + lateBy);
    const rhythm = repeatLine(interval);
    const choices = choicesFor(data);
    const occurrenceFacts = facts([
      ["Due", firstDue],
      ["Repeat", rhythm + " " + anchor],
      ...(completionBased ? [["Sample today", finished] as const] : []),
    ]);
    const due = {
      settled: true,
      slots: { summary: delivered(subject), facts: occurrenceFacts },
    };
    return {
      schedule: {
        slots: {
          facts: scheduleFacts(data, firstDue, anchor, "On", "Current due"),
          context: note("This saved schedule is read-only. The reminder has not arrived yet."),
        },
        handoff: "reminder_received",
      },
      reminder_received: {
        ...due,
        slots: {
          ...due.slots,
          context: note("This alert was received. Nothing was completed or rescheduled."),
        },
      },
      repeat: {
        caption: subject,
        slots: {
          collection: {
            ...(choices.length > 1
              ? {
                  Chips: {
                    style: "choose",
                    items: choices.map(({ id, label }) => ({ label, on: id === cadence })),
                  },
                  Choice: {
                    at: choices.findIndex(({ id }) => id === cadence),
                    options: choices.map(({ label, sub }) => ({ title: label, sub })),
                  },
                }
              : {}),
            List: {
              rows: choices.map(({ id, label }) => ({
                title: label,
                goto: "repeat",
                ...(id === cadence ? { badge: "Selected" } : {}),
              })),
            },
          },
          related: links(["Custom interval", "custom_interval"]),
        },
        next: "first_date",
      },
      custom_interval: {
        caption: subject,
        slots: { collection: input("Interval in days", interval, "number", "Use whole days.") },
        next: "first_date",
      },
      first_date: {
        caption: subject,
        slots: { collection: input("First due date", date, "date") },
        next: "alert_time",
      },
      alert_time: {
        caption: subject,
        slots: { collection: input("Alert time (GMT)", time, "time") },
        next: completionBased ? "completion_rule" : "review",
      },
      completion_rule: {
        caption: subject,
        slots: {
          facts: facts([
            ["Activity", subject],
            ["Repeat", rhythm],
          ]),
          context: note(rhythm + " after you mark it done. Finishing late moves the next due date."),
        },
        next: "review",
      },
      review: { slots: { facts: scheduleFacts(data, firstDue, anchor, "Requested") }, next: "scheduled" },
      scheduled: scheduled(firstDue, subject),
      waiting: {
        slots: {
          facts: scheduleFacts(data, firstDue, anchor, "On"),
          context: note("The first alert hasn't fired yet."),
        },
        next:
          option === "occurrence_controls"
            ? "due_with_controls"
            : option === "alert_only"
              ? "due_alert"
              : "due",
      },
      due: { ...due, next: "completed" },
      due_alert: { ...due, next: "alert_dismissed" },
      alert_dismissed: {
        settled: true,
        slots: {
          facts: scheduleFacts(data, nextDue, anchor, "On", "Next due"),
          context: note("Reminder dismissed. The schedule is unchanged."),
        },
      },
      due_with_controls: {
        ...due,
        caption: firstDue.replace(" at ", " ") + " · " + rhythm,
        slots: {
          summary: delivered(subject),
          facts: facts([["Alerts", "On"]]),
          related: links(["Snooze 2 hours", "snoozed"], ["Skip this one", "skipped"]),
        },
        next: "completed",
      },
      completed: {
        settled: true,
        slots: {
          highlight: result("Next reminder scheduled", nextDue, "check"),
          facts: accepted(subject, "Completed occurrence: " + firstDue + "."),
        },
      },
      snoozed: {
        settled: true,
        caption: subject,
        slots: {
          facts: occurrenceFacts,
          context: note("This alert moves to " + dueAt(date, time, 0, 2) + ". The repeat rule is unchanged."),
        },
      },
      skipped: {
        settled: true,
        caption: subject,
        slots: { facts: occurrenceFacts, context: note("Not marked done. Next alert: " + nextDue + ".") },
      },
    };
  },
  states: (data, option) => {
    const { subject = sample.subject, date = sample.date, time = sample.time, issue, retry_step } = data;
    const firstDue = dueAt(date, time);
    if (option === "view_only")
      return {
        empty: {
          hideActions: true,
          copy: { title: "Existing schedule", empty: "No current schedule for {subject}." },
        },
        waiting: {
          slots: {
            facts: scheduleFacts(data, firstDue, "from the first due date", "On", "Current due"),
            context: note("The saved schedule is unchanged. The reminder has not arrived yet."),
          },
        },
        error: {
          hideActions: true,
          copy: { title: "Schedule unavailable" },
          caption: subject,
          slots: {
            facts: facts([["Activity", subject]]),
            summary: banner("Lookup failed. The existing schedule has not changed."),
          },
        },
        refusal: {
          slots: {
            facts: scheduleFacts(data, firstDue, "from the first due date", "Off", "Current due"),
            context: note("Device alerts are unavailable. The existing schedule is unchanged."),
          },
        },
        success: {
          hideActions: true,
          copy: { title: "Reminder received" },
          settled: true,
          slots: {
            highlight: result("Alert received", firstDue, "bell"),
            facts: delivered(subject),
          },
        },
      };
    return {
      empty: { next: "repeat" },
      waiting: {
        slots: {
          facts: scheduleFacts(data, firstDue, "from the first due date", "On"),
          context: note("The first alert hasn't fired yet."),
        },
      },
      error: {
        caption: subject,
        slots: {
          facts: facts([["Activity", subject]]),
          summary: banner(issue ?? "The schedule couldn't be saved. Your draft is still here."),
        },
        next: retry_step ?? "review",
      },
      refusal: {
        settled: true,
        slots: {
          facts: scheduleFacts(data, firstDue, "from the first due date", "Off"),
          context: note(
            "Your schedule is saved in the app. Allow notifications in your device settings to receive alerts.",
          ),
        },
      },
      success: scheduled(firstDue, subject),
    };
  },
} satisfies FlowFixture;
