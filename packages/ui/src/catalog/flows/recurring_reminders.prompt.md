## Purpose

View or save a repeating schedule and receive its reminders without losing the schedule.

## Pick

Use for repeating schedules, including view_only when an external job supplies the existing schedule and this person only views it and receives reminders.

## Avoid

Do not use for one-time alerts, booking a scarce time, asking for approval, reporting a problem, checking in, returning a loan, logging a past event, sending a message, or organizing a collection.

## Writer

- Keep the same subject through setup, review, the next due reminder and its outcome. Show the repeat rule, first due date, local time and zone, and whether device alerts are enabled. A saved schedule is not a delivered alert.
- Use short repeat choices when they fit; ask for a positive whole interval for custom day rules. For completion-based repeat, explain that the next due date is calculated after completion, not from the previous due date.
- Show what is due now. view_only uses schedule and reminder_received with no setup, completion, dismissal or rescheduling controls; receiving an alert leaves due time and completion unchanged. Otherwise distinguish dismissal, completion, snooze and skip without rewriting cadence.
- Keep permission and delivery honest. For view_only reuse state treatments with read-only copy: empty means no current schedule (no setup action), waiting retains saved facts, error retains the existing record, refusal promises no alerts, and success identifies only the received alert. These are host read/delivery states, not new recipe operations. Editable paths retain failed drafts.
