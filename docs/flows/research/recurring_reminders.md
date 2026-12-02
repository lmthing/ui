# Recurring reminders

## Job and roles

Keep a repeating schedule for an activity and remind the person when the next occurrence is due.
The **schedule owner** sets the rule, receives the alert, and deals with the occurrence. This is
one person in the researched paths below. The scheduler delivers an occurrence; it is not a second
human role and does not approve or complete the work.

## References

| Source                                                                              | Public observation                                                                                                                                                       |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [Todoist: recurring dates][todoist]                                                 | The iOS scheduler shows ordinary repeat choices first. The custom editor then exposes the anchor, interval, applicable days and end condition.                           |
| [Todoist: completing a repeat][complete]                                            | The current item advances to a new date without leaving its list. A completion stays in history. A late completion can move the next date, depending on the repeat rule. |
| [Todoist: reminders][alerts]                                                        | A reminder can be tied to each occurrence or to one date only. The mobile alert can be postponed without completing the task.                                            |
| [Apple Reminders: dates and locations][apple]                                       | Date and time are set before the repeat menu; Custom adds a frequency, count and the applicable day pattern, such as selected weekdays for a weekly rule.                |
| [Apple Reminders in iPhone Calendar][apple-calendar]                                | Dated reminders appear in the calendar; future occurrences may be visible but aren't completable before the current one.                                                 |
| [Planta: getting started][planta]                                                   | The care to-do list gives the owner a way to complete a task or open the control that snoozes or skips it.                                                               |
| [Google Calendar: repeating events][google-calendar]; [notifications][google-alert] | Calendar creates dated occurrences from a series rule and alerts the owner; it has no task-completion step for the event.                                                |
| [Apple HIG: notifications][consent]; [feedback][feedback]                           | Obtain consent before sending alerts. Use nearby status for routine changes, and reserve stronger feedback for a settled action worth confirming.                        |

## Common flow, schedule owner

This is the blueprint's synthesis, not a claim that every app shows each separate screen.

| Screen                      | Top to bottom                                                                                                                | Primary action and next step                                                                                               | Evidence                                                                  |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Choose a repeat             | Job title and activity; a short list of common intervals; a separate custom action                                           | Use the selected interval → first date; custom → interval entry first                                                      | [Todoist][todoist], [Apple Reminders][apple]                              |
| Set an interval             | Activity; field with an explicit unit and a positive-whole-number hint                                                       | Continue → first date                                                                                                      | [Todoist custom][todoist], [Apple custom][apple]                          |
| First date, then alert time | Activity; a labelled date on one screen and labelled time with zone on the next                                              | Continue → time; review → schedule review (via the rule explanation if completion-based)                                   | [Apple Reminders][apple], [Todoist reminders][alerts]                     |
| Repeat after completion     | Activity; plain-language explanation of what a late completion changes                                                       | Review schedule → review                                                                                                   | [Todoist recurrence anchors][todoist]                                     |
| Schedule review             | Activity; readable rule, first due date in local time, device-alert status                                                   | Save schedule → confirmation, or an explicit no-alert outcome                                                              | [Apple date and repeat][apple], [Apple HIG][consent]                      |
| Saved, then waiting         | Confirmation with first due time and subject; on reopening, saved schedule facts and whether the next alert is still pending | View schedule → waiting. At the due time the scheduler hands off a reminder; only the gallery has a manual preview action. | [Apple Calendar][apple-calendar], [Apple HIG][feedback]                   |
| Due occurrence              | Subject from the alert and exact due time with repeat rule; a secondary snooze/skip grid when offered; primary action        | Mark done → completed; where offered, snooze, skip or dismiss → their distinct outcomes                                    | [Todoist][complete], [Planta][planta], [Google Calendar][google-alert]    |
| Outcome                     | Completion proof and next due time; for dismiss, snooze or skip, facts and what changed                                      | Return to the saved schedule in the real product; the gallery ends the sample at this proof                                | [Todoist][complete], [Planta][planta], [Google Calendar][google-calendar] |

## Schedule owner states

| State   | Screen and next action                                                                                                                                 | Evidence or application                                                                                                         |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Empty   | Name the missing schedule for this subject, then offer setup. Zero schedules is not a failed alert.                                                    | Blueprint application of the dated collection in [Apple Calendar][apple-calendar] and clear action feedback in [HIG][feedback]. |
| Waiting | Show the saved rule, next due date and enabled alert status; say it has not fired. Do not offer completion of a later instance as if it were current.  | [Apple Calendar][apple-calendar].                                                                                               |
| Error   | Keep the invalid or unsaved draft; explain what needs changing or why saving failed, then return to that step. Do not display a saved receipt.         | Blueprint recovery pattern following [HIG feedback][feedback].                                                                  |
| Refusal | The user has not allowed device alerts. If the in-app schedule was saved, leave it visible and explain how to opt in later. No device-alert promise.   | [Apple HIG consent][consent], [Todoist reminder settings][alerts].                                                              |
| Success | Name the saved schedule and first due time, or name the settled occurrence and the next due time. Neither is proof a future device alert was received. | [Todoist completion][complete], [HIG feedback][feedback].                                                                       |

## Where the references differ

| Kind                                   | Difference, rationale and binding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SLOT · `repeat.collection`             | Todoist's scheduler lists suggested repeat rules before Custom; Apple Reminders offers a repeat-option menu before custom frequency settings. Keep Chips/Choice for 2–7 short options within their schema limits. Use selectable List rows for one to many items, or long labels: one row press selects one rule, only that row says “Selected,” and Use this repeat continues. The singleton treatment adapts these shipped menus; it does not claim their built-in menus contain only one rule. [Todoist][todoist], [Apple][apple]. |
| SLOT · `custom_interval.collection`    | Custom means more than presentation when the app supports compound rules, but a single known unit needs only a labelled number field. Both documented editors expose a count under the chosen frequency; see the [compound-editor proposal](../components/RecurrenceEditor.md). [Todoist][todoist], [Apple][apple].                                                                                                                                                                                                                   |
| SLOT · `waiting.facts` and `due.facts` | Apple can place a reminder at its date and time in a calendar; Todoist can keep today's task in a list. The single-record screen needs the exact due time, not a calendar grid fabricated from one occurrence. Use named facts alongside the active subject. [Apple Calendar][apple-calendar], [Todoist][complete].                                                                                                                                                                                                                   |
| OPTION · `completion_based`            | Todoist can calculate the next due date from the rule's scheduled date or from the actual completion. Use the latter only when the interval should restart after work is done. [Todoist][todoist].                                                                                                                                                                                                                                                                                                                                    |
| OPTION · `alert_only`                  | A Google Calendar occurrence is a dated notice, not a task to check off. If the job only needs an alert on a fixed schedule, dismiss the alert without a completion or skip record. [Google Calendar repeat][google-calendar], [notifications][google-alert].                                                                                                                                                                                                                                                                         |
| OPTION · `occurrence_controls`         | Todoist mobile postpones the alert; Planta lets the owner postpone or skip from the task. Offer those as separate outcomes only where postponing or omitting one occurrence is valid. A snoozed alert is not a new schedule; a skipped occurrence is not a completion. [Todoist reminders][alerts], [Planta][planta].                                                                                                                                                                                                                 |

Planta also documents app-specific predictions based on plant and location data and care history
([source][planta]). A system that calculates _whether or when_ to water from those inputs is not
this explicit repeating rule. The preset does not invent a prediction or silently adjust a cadence.

### View-only variant

`view_only` replaces setup and occurrence actions with an externally supplied existing schedule and
receive-only reminders. The protocol's group slot remains `setup`; the screen is not an editor.

| Screen              | Researched slots and copy                                                                                                                                                                                                                | Next                                                        |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `schedule`          | Header “Existing schedule”; KeyValue rows for subject, saved rule, current due time with zone, alert status and reference; neutral Note for the pending alert. Reuses waiting facts ([Apple Calendar][apple-calendar], [HIG][feedback]). | The host delivers the reminder. No save or setup action.    |
| `reminder_received` | Header “Reminder received”; full HandoffReceipt and KeyValue rows from the due-alert treatment, then neutral Note stating that receipt changes neither completion nor due time ([Google alerts][google-alert], [HIG][feedback]).         | No completion, dismiss, snooze, skip or reschedule control. |

Each slot has one existing researched alternative with its existing shared axes. Reuse state treatments
with read-only copy: empty names a missing current schedule without setup; waiting retains saved facts;
lookup/delivery error retains the record; refusal makes no device-delivery promise; success identifies
the received alert only. These are host read/delivery states, not added recipe operations.

Played evidence (390 px, calm light, simulated records): [existing schedule](../evidence/recurring_reminders-schedule-390.png)
and [received reminder](../evidence/recurring_reminders-reminder_received-390.png).

## Catalog slot alternatives and axes

Values below are subsets of the 13 [shared axes](../../implementation-plan.md#42a-shared-variant-axes).
An unlisted axis is not offered. Delivery/cadence/permission are behavior, never variant values.

| Slot                      | Component · allowed values                                                                                                           | When to use and refs                                                                                                                                                                                                                                                                    |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Header                    | Header · default                                                                                                                     | Name the current action or outcome with the subject nearby. [Todoist][todoist], [HIG][feedback].                                                                                                                                                                                        |
| Repeat collection         | Chips · `lead:none`; Choice · `detail:full`; List · `arrange:rows`, `detail:full`, `lead:none`, `trail:none`                         | Chips/Choice keep short cadence choices (2–6 / 2–5 respectively). List carries one to many options or long labels (1–6 per bound page, title up to 28 characters); existing row presses select one rule before continuing, not independent toggles. [Todoist][todoist], [Apple][apple]. |
| Setup fields              | Field · `detail:full`                                                                                                                | Positive count, date or time with a persistent label and unit or zone. [Apple][apple], [Todoist][todoist].                                                                                                                                                                              |
| Reminder and review facts | KeyValue · `arrange:rows`                                                                                                            | Display the exact bound timing, subject and alert status where relevant. [Apple][apple], [Todoist][todoist].                                                                                                                                                                            |
| Settled receipt           | HandoffReceipt · `detail:full`                                                                                                       | Durable confirmation when the schedule is saved or one occurrence is presented. [Apple Calendar][apple-calendar], [HIG][feedback].                                                                                                                                                      |
| Context                   | Note · `tone:neutral`; Banner · `tone:bad` on error                                                                                  | Routine timing, scope of a choice or no-alert explanation; switch to the error slot for failure with recovery. [Apple Calendar][apple-calendar], [HIG feedback][feedback], [HIG consent][consent].                                                                                      |
| State highlight           | Empty · default; Success · `detail:full`                                                                                             | State-specific slots: label missing schedules, or confirm settled changes. [Apple Calendar][apple-calendar], [Todoist][complete], [HIG][feedback].                                                                                                                                      |
| Related choices           | List · `arrange:rows`, `lead:none`, `trail:chevron` for custom repeat; `arrange:grid`, `lead:none`, `trail:none` for snooze and skip | Keep the two short occurrence choices side by side and make completion primary. [Todoist][todoist], [Planta][planta].                                                                                                                                                                   |
| Actions                   | Button · default                                                                                                                     | Keep one clear next action such as save, mark done, or dismiss. [Todoist][complete], [Google Calendar][google-alert].                                                                                                                                                                   |

## Motion

Use `record_arrive` only on the received HandoffReceipt at save confirmation, due hand-off,
and acknowledged completion. Do not replay it on the waiting screen or on permission refusal.
Keep reduced-motion feedback readable without animation. [Apple HIG feedback][feedback].

## Copy patterns

- Rule: “Every {interval} days” or “Every {interval} days after completion.” Make the anchor
  and unit visible. [Todoist][todoist].
- Waiting: “Next alert: {first_due}. It hasn't fired yet.” Use a real local date, time and zone.
  [Apple][apple], [HIG][feedback].
- Empty: “No reminders for {subject}.” Offer “Set a schedule.”
  [Apple Calendar][apple-calendar], [HIG][feedback].
- Occurrence: “Mark done,” “Snooze {duration},” “Skip this one.” Say what changed and when the
  next alert is expected. Keep the date of the completed occurrence alongside the next alert.
  [Todoist][complete], [Todoist reminders][alerts], [Planta][planta].

## Edge cases

- An invalid or blank interval does not save; retain the draft, return focus to the field, and
  keep the correction beside it. When
  binding a calendar rule, define month-end, leap-day, DST and travel-time handling; always
  show the effective zone. [Apple custom date rules][apple], [HIG feedback][feedback].
- A late check-off on a fixed cadence must be distinguished from starting the interval over;
  do not silently queue every missed occurrence. [Todoist overdue behavior][complete].
- Skip, snooze and complete must apply to the same current occurrence; future items should not
  claim completion early, and skipping should not create completion history.
  [Apple Calendar][apple-calendar], [Planta][planta].
- A single-date alert on a repeating record is not a repeating alert. Denial or disabled device
  alerts must stay visible separately from schedule status. [Todoist reminders][alerts], [HIG][consent].

Covers jobs: Ledge `plant_owner/watering_schedule`, `plant_owner/watering_reminders`; any “remind me every N days” job.

[todoist]: https://www.todoist.com/help/todoist/features/introduction-to-recurring-dates-YUYVJJAV
[complete]: https://www.todoist.com/help/todoist/features/complete-a-task-with-a-recurring-date-dmI6SVqdP
[alerts]: https://www.todoist.com/help/todoist/features/introduction-to-reminders-9PezfU
[apple]: https://support.apple.com/guide/reminders/add-dates-or-locations-to-reminders-remnd4b206fb/mac
[apple-calendar]: https://support.apple.com/guide/iphone/use-reminders-iph14f1d32a5/ios
[planta]: https://getplanta.com/discover/getstartedwithplanta
[google-calendar]: https://support.google.com/calendar/answer/37115?hl=en&co=GENIE.Platform%3DAndroid
[google-alert]: https://support.google.com/calendar/answer/37242?hl=en&co=GENIE.Platform%3DAndroid
[consent]: https://developer.apple.com/design/human-interface-guidelines/notifications
[feedback]: https://developer.apple.com/design/human-interface-guidelines/feedback
