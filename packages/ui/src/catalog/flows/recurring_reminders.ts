import { prompt } from "../../entry/flow-recurring_reminders.generated";
import type { FlowBlueprint } from "./blueprint";
import { flowDesignGuidance, screenParts } from "./screens";

const { alt, screen, step } = screenParts("todoist");
const owner = step("schedule_owner");
const facts = alt(
  "KeyValue",
  "Keep the repeat rule and the local date with the reminder they belong to.",
  { arrange: ["rows"] },
  "todoist",
  "apple",
);
const receipt = alt(
  "HandoffReceipt",
  "Use a durable receipt when the scheduler accepts the rule or hands a due occurrence to its owner.",
  { detail: ["full"] },
  "apple",
  "feedback",
);
const timing = alt(
  "Note",
  "Show when the next alert is expected without implying it was delivered.",
  { tone: ["neutral"] },
  "apple",
  "feedback",
);
const confirmed = {
  highlight: alt(
    "Success",
    "Confirm a saved schedule or a settled occurrence outcome, not delivery of a future alert.",
    { detail: ["full"] },
    "todoist_complete",
    "feedback",
  ),
  facts: receipt,
};
const completed = {
  ...confirmed,
  facts: alt(
    "HandoffReceipt",
    "Identify the completed occurrence by its original due time, separate from the next alert.",
    { detail: ["full"] },
    "todoist_complete",
    "feedback",
  ),
};
const due = {
  summary: receipt,
  facts,
};

export const recurringReminders: FlowBlueprint<"recurring_reminders"> = {
  ...prompt,
  id: "recurring_reminders",
  title: "Recurring reminders",
  roles: ["schedule_owner"],
  references: {
    todoist: {
      app: "Todoist",
      url: "https://www.todoist.com/help/todoist/features/introduction-to-recurring-dates-YUYVJJAV",
      observation:
        "The scheduler offers familiar cadences first and opens a separate editor for a custom rule, which can run from a scheduled or a completed date.",
    },
    todoist_complete: {
      app: "Todoist",
      url: "https://www.todoist.com/help/todoist/features/complete-a-task-with-a-recurring-date-dmI6SVqdP",
      observation:
        "Completing an occurrence moves the recurring task forward without dropping its entry from the project.",
    },
    todoist_alert: {
      app: "Todoist",
      url: "https://www.todoist.com/help/todoist/features/introduction-to-reminders-9PezfU",
      observation:
        "Recurring alerts are distinct from single-date alerts; mobile users can defer an alert temporarily.",
    },
    apple: {
      app: "Apple Reminders",
      url: "https://support.apple.com/guide/reminders/add-dates-or-locations-to-reminders-remnd4b206fb/mac",
      observation:
        "Date and time precede repetition; a custom frequency can reveal the interval and applicable day controls.",
    },
    apple_calendar: {
      app: "Apple Reminders",
      url: "https://support.apple.com/guide/iphone/use-reminders-iph14f1d32a5/ios",
      observation:
        "Calendar shows scheduled reminders at their set time and gates completion of a future instance on finishing the current one.",
    },
    planta: {
      app: "Planta",
      url: "https://getplanta.com/discover/getstartedwithplanta",
      observation:
        "The care task list supports finishing, postponing or passing over a task instead of treating every reminder as something that must be done immediately.",
    },
    google_calendar: {
      app: "Google Calendar",
      url: "https://support.google.com/calendar/answer/37115?hl=en&co=GENIE.Platform%3DAndroid",
      observation:
        "A repeating event generates dated instances from the series rule rather than from a completion log.",
    },
    google_alert: {
      app: "Google Calendar",
      url: "https://support.google.com/calendar/answer/37242?hl=en&co=GENIE.Platform%3DAndroid",
      observation: "An event's notification informs the owner without asking them to record a completion.",
    },
    consent: {
      app: "Apple HIG",
      url: "https://developer.apple.com/design/human-interface-guidelines/notifications",
      observation:
        "Sending device notifications requires consent; denied alerts should not be represented as scheduled delivery.",
    },
    feedback: {
      app: "Apple HIG",
      url: flowDesignGuidance.hig,
      observation: "Signal meaningful state changes while leaving routine status close to its subject.",
    },
  },
  steps: {
    repeat: owner(
      "form",
      "Choose a repeat",
      {
        collection: [
          ...alt(
            "Chips",
            "Use single-choice chips for 2–7 short intervals within the component limit that need no explanation.",
            { lead: ["none"] },
            "todoist",
            "apple",
          ),
          ...alt(
            "Choice",
            "Use single-choice radio rows for 2–7 short intervals within the component limit when supporting text helps.",
            { detail: ["full"] },
            "todoist",
            "apple",
          ),
          ...alt(
            "List",
            "Use selectable rows for one to many items within the row limit, or long labels; a row press selects one repeat before Use this repeat, with only that row marked Selected.",
            { arrange: ["rows"], detail: ["full"], lead: ["none"], trail: ["none"] },
            "todoist",
            "apple",
          ),
        ],
        related: alt(
          "List",
          "Give custom repeat its own entry below common choices without competing with the primary action.",
          { arrange: ["rows"], lead: ["none"], trail: ["chevron"] },
          "todoist",
          "apple",
        ),
      },
      "Use this repeat",
    ),
    custom_interval: owner(
      "form",
      "Set an interval",
      {
        // Use a numeric Field for day-only rules; see docs/flows/components/RecurrenceEditor.md for compound rules.
        collection: alt(
          "Field",
          "Use a numeric field when only a positive interval in one known unit is needed.",
          { detail: ["full"] },
          "todoist",
          "apple",
        ),
      },
      "Continue",
    ),
    first_date: owner(
      "form",
      "Choose the first day",
      {
        collection: alt(
          "Field",
          "Use a date field for the first actual occurrence, not a date chosen from future repeats.",
          { detail: ["full"] },
          "apple",
          "todoist",
        ),
      },
      "Continue",
    ),
    alert_time: owner(
      "form",
      "Choose an alert time",
      {
        collection: alt(
          "Field",
          "Give an editable time a visible label and show its time zone.",
          { detail: ["full"] },
          "apple",
          "todoist_alert",
        ),
      },
      "Review schedule",
    ),
    completion_rule: owner(
      "detail",
      "Repeat after completion",
      {
        facts,
        context: alt(
          "Note",
          "Explain that a late completion moves the next due date; don't preview dates that depend on a future completion.",
          { tone: ["neutral"] },
          "todoist",
        ),
      },
      "Review schedule",
    ),
    review: owner("detail", "Review schedule", { facts }, "Save schedule"),
    scheduled: owner("success", "Schedule saved", confirmed, "View schedule", "record_arrive"),
    waiting: owner("detail", "Next reminder", { facts, context: timing }, "Preview due reminder"),
    due: owner("detail", "Reminder due", due, "Mark done", "record_arrive"),
    due_alert: owner("detail", "Reminder due", due, "Dismiss reminder", "record_arrive"),
    alert_dismissed: owner("detail", "Next reminder", {
      facts,
      context: alt(
        "Note",
        "Show when the next alert is scheduled without implying dismissing did or skipped the work.",
        { tone: ["neutral"] },
        "google_calendar",
        "google_alert",
      ),
    }),
    due_with_controls: owner(
      "detail",
      "Reminder due",
      {
        summary: receipt,
        facts,
        related: alt(
          "List",
          "Keep completion primary; show two short secondary choices below the receipt, with cadence visible beside the due time.",
          { arrange: ["grid"], lead: ["none"], trail: ["none"] },
          "planta",
          "todoist_alert",
        ),
      },
      "Mark done",
      "record_arrive",
    ),
    completed: owner("success", "Occurrence completed", completed, undefined, "record_arrive"),
    snoozed: owner("detail", "Reminder snoozed", { facts, context: timing }),
    skipped: owner("detail", "Occurrence skipped", { facts, context: timing }),
    schedule: owner("detail", "Existing schedule", { facts, context: timing }),
    reminder_received: owner(
      "detail",
      "Reminder received",
      {
        ...due,
        context: alt(
          "Note",
          "Identify the received alert without claiming completion, dismissal or a changed due time.",
          { tone: ["neutral"] },
          "google_alert",
          "feedback",
        ),
      },
      undefined,
      "record_arrive",
    ),
  },
  states: {
    empty: {
      ...screen(
        "list",
        "Reminders",
        {
          highlight: alt(
            "Empty",
            "Explain that no repeating schedule exists and make setup the next action.",
            {},
            "apple_calendar",
            "feedback",
          ),
        },
        "Set a schedule",
      ),
      copy: {
        title: "Reminders",
        primaryAction: "Set a schedule",
        empty: "No reminders for {subject}.",
      },
    },
    waiting: {
      ...screen("detail", "Next reminder", { facts, context: timing }),
      copy: { title: "Next reminder", waiting: "Next alert: {first_due}. It hasn't fired yet." },
    },
    error: screen(
      "detail",
      "Schedule not saved",
      {
        facts,
        summary: alt(
          "Banner",
          "Say what prevented saving and keep the owner's draft for correction or retry.",
          { tone: ["bad"] },
          "feedback",
        ),
      },
      "Return to setup",
    ),
    refusal: screen("detail", "Device alerts off", {
      facts,
      context: alt(
        "Note",
        "Keep the saved in-app schedule visible; state that device alerts are off and explain how to enable them.",
        { tone: ["neutral"] },
        "consent",
      ),
    }),
    success: screen("success", "Schedule saved", confirmed, "View schedule", "record_arrive"),
  },
  options: {
    view_only: {
      when: "Replace setup and occurrence actions with viewing an externally supplied schedule and receiving its reminder. Keep the current due facts unchanged; never create, complete, dismiss, snooze or reschedule.",
      steps: ["schedule", "reminder_received"],
    },
    alert_only: {
      when: "Use on a fixed cadence when the listener only needs a notification, not a completion or skip record.",
      steps: ["due_alert", "alert_dismissed"],
    },
    completion_based: {
      when: "Use for tasks where the full interval must elapse after the last actual completion, even if it was late.",
      steps: ["completion_rule"],
    },
    occurrence_controls: {
      when: "Offer snooze and skip only when the person may safely defer or omit one occurrence without changing the rule.",
      steps: ["due_with_controls", "snoozed", "skipped"],
    },
  },
};
