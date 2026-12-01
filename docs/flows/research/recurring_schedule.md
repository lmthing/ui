# Recurring Schedule (recurring_schedule)

Job: Define a repeating cadence for a task, event, or routine, act on each generated occurrence (complete, skip, or reschedule), and change or stop the series without corrupting past history. Roles: Owner (creates and maintains the schedule, logs each occurrence), Participant (optional — views shared occurrences and receives reminders on shared calendars or care plans).

## References

| App | Platform | Source URL | What we looked at |
| --- | --- | --- | --- |
| Apple Reminders | iOS, macOS | https://support.apple.com/guide/iphone/make-reminders-iph88463e18/ios | Preset and custom repeat rules (frequency, interval, weekdays), natural-language entry, automatic next-instance generation on check-off, scheduled smart list. |
| Google Calendar | Web, iOS, Android | https://support.google.com/calendar/answer/37115 | Custom recurrence dialog (interval, weekday pills, end-never / on-date / after-N-occurrences), series split prompt ("This event" / "This and following events" / "All events"). |
| Todoist | Web, iOS, Android | https://todoist.com/help/articles/introduction-to-recurring-due-dates-YUYVJJAV | Natural-language recurring parsing with inline token highlighting, fixed calendar (`every`) vs. after-completion (`every!`) anchors, postpone/reschedule vs. "Complete forever". |
| Apple Health (Medications) | iOS, watchOS | https://support.apple.com/en-us/105064 | Cyclical and fixed-time daily/weekly schedules, explicit Taken vs. Skipped logging (from notification or log screen), 30-minute follow-up reminders, adherence history log. |
| Todoist (App Store) | iOS | https://apps.apple.com/us/app/todoist-to-do-list-calendar/id572688855 | Shipped mobile recurring task capture, natural-language date token highlighting, and upcoming schedule list. |
| Structured (App Store) | iOS | https://apps.apple.com/us/app/structured-daily-planner-todo/id1499198946 | Visual 24-hour vertical day timeline with repeating task cards, recurrence indicators, and bottom-sheet exception menus. |
| Apple Reminders & Google Calendar (App Store) | iOS | https://apps.apple.com/us/app/reminders/id1108187841 / https://apps.apple.com/us/app/google-calendar-getting-things-done/id909319292 | Shipped iOS scheduled smart list, custom repeat builders, and series-split scope sheets. |
| Refero (Calendar & Date Pickers) | Web / iOS | https://refero.design/ | Real-world calendar, date/time picker, and recurring rule popover layouts from Amie, Structured, and Calendly. |
| Mobbin & 60fps.design | iOS / Web | https://mobbin.com/apps / https://60fps.design | Mobile recurring task flows (Todoist, Structured) and high-framerate calendar/task completion micro-interactions. |

## Common flow

### Role: Owner

1. **Upcoming schedule screen**
   - Top to bottom: screen header with view switcher (Today / Upcoming / All series) and create button; overdue or missed-occurrence alert banner when items are past due; calendar strip or month grid marking days with scheduled occurrences; chronological list or checklist of due occurrences grouped by date, each showing title, scheduled time, recurrence indicator, and quick check-off or log control.
   - Primary action: Check off / log the current occurrence (or tap "New schedule" to create a series).
   - What happens next: Checking off an occurrence records completion, briefly offers Undo, and automatically advances or reveals the next occurrence according to the series rule; tapping "New schedule" opens the schedule creation screen.

2. **Create / edit series rule screen**
   - Top to bottom: screen header with Cancel and Save actions; item title and optional notes/category fields; start date and time picker (or natural-language date input); repeat cadence selector (presets like Daily, Weekdays, Weekly, Monthly, or Custom); when Custom is chosen, an interval + unit control, day-of-week or day-of-month selector, anchor mode (fixed calendar vs. after completion), and end condition (never, end date, or occurrence count) with a plain-language preview of the rule and next dates; reminder / follow-up alert toggles.
   - Primary action: Save schedule.
   - What happens next: If creating a new series, the first occurrence appears in the upcoming schedule. If editing an existing series, a scope confirmation sheet appears ("This occurrence only" / "This and following" / "All occurrences") before saving.

3. **Occurrence detail & exception screen**
   - Top to bottom: screen header with item title and Edit/Delete actions; summary card showing the current occurrence's due date/time, recurrence rule in plain language, and current status (due, overdue, taken, skipped); quick exception actions (Complete/Taken, Skip this occurrence, Snooze/Postpone, Reschedule this occurrence); past adherence or completion history timeline showing prior occurrences and whether each was completed, skipped, or missed.
   - Primary action: Mark complete / Taken (or Skip / Reschedule for an exception).
   - What happens next: Logging an outcome updates the occurrence status and appends a timestamped entry to history; postponing or rescheduling moves only that occurrence (creating an exception) while keeping the underlying rule intact, unless the owner edits the series rule itself.

4. **Edit / stop series scope sheet**
   - Top to bottom: sheet title explaining that the item belongs to a repeating series; radio/choice list of scope options ("This occurrence only", "This and following occurrences", "All occurrences" — or "Complete forever" / "End series"); confirm and cancel actions.
   - Primary action: Apply change to chosen scope.
   - What happens next: The chosen scope is updated (splitting the series into a closed past series and a new future series when "This and following" is chosen), and the owner returns to the upcoming schedule with a confirmation toast/banner.

### Role: Participant (shared schedules / care plans)

1. **Shared schedule view**
   - Top to bottom: screen header with series or calendar name and owner attribution; calendar or grouped list of upcoming occurrences; read-only occurrence detail showing time, recurrence summary, and any single-date overrides or cancellations.
   - Primary action: Acknowledge / RSVP or mute reminders for the series.
   - What happens next: Notification preference or attendance status updates for the participant without altering the owner's recurrence rule.

## States

- **Empty**
  - Owner: Clean empty state on the upcoming queue ("Nothing scheduled for today" or "No repeating schedules yet") with a single primary button to create the first recurring item; on a filtered day with no occurrences, show the date and a quick jump to the next scheduled occurrence.
  - Participant: Quiet empty state noting no upcoming shared occurrences on the selected range.
- **Waiting**
  - Owner: While syncing a series split or recalculating occurrences across devices, keep the current list visible with a subtle inline syncing state on the edited series rather than blocking the entire schedule; for snoozed or follow-up-pending items (like Apple Health Medications), show a "Due now — follow-up in 20 min" status badge until logged.
  - Participant: Waiting for owner confirmation after proposing a new time on a single occurrence shows a pending badge on that occurrence only.
- **Error**
  - Owner: Invalid custom rule (e.g., end date before start date, zero interval, or no weekday selected for a weekly rule) shows an inline validation error next to the offending control and disables Save; sync failure shows a retry banner without discarding the local log.
  - Participant: Stale calendar sync shows a subtle "Last updated X min ago — Retry" banner.
- **Refusal**
  - Owner: Attempting to select "This and following occurrences" on the very first occurrence of a series omits or disables that choice (as Google Calendar does) because there is no prior history to split; attempting to edit a read-only subscribed or shared series refuses with an explanation ("Only the organizer can change this schedule").
  - Participant: Attempting to delete or modify the series rule is refused with an option to remove only from their own view or notify the owner.
- **Success**
  - Owner: Checking off an occurrence gives immediate check feedback, rolls the item smoothly to its next due date (or marks it logged in the day's list), and shows a brief Undo bar; saving a new or split series confirms with the plain-language cadence ("Repeats every 2 weeks on Tue & Thu").
  - Participant: Updating attendance or reminder settings shows a brief inline confirmation.

## Where apps differ and why

- **Recurrence anchor mode — OPTION**
  - A: Fixed calendar anchor — occurrences snap to calendar dates regardless of late completion (Google Calendar, Apple Reminders default, Todoist `every`), fits when the schedule is tied to external dates or clock times (meetings, bills, trash day, medication windows).
  - B: Relative after-completion anchor — next due date is computed from the actual completion date (Todoist `every!`), fits when spacing between actions matters more than the calendar day (watering plants, changing filters, haircuts).
- **Rule entry modality — SLOT (facts / form)**
  - A: Structured preset list + Custom rule builder screen (Apple Reminders, Google Calendar, Apple Health Medications), fits when users prefer guided controls with zero syntax recall and explicit end-condition pickers.
  - B: Natural-language inline text parser with live highlighted tokens (Todoist, Apple Reminders with Apple Intelligence), fits power users who capture many repeating tasks quickly by typing "every 2nd Tue at 9am".
- **Handling a missed or skipped occurrence — OPTION**
  - A: Explicit three-state log: Taken / Skipped / Missed, keeping a permanent adherence record per slot (Apple Health Medications), fits health, compliance, and habit tracking where skipping must be distinguished from forgetting.
  - B: Overdue rollover + postpone/reschedule without a separate "Skipped" state (Apple Reminders, Todoist), fits personal task managers where overdue items stay actionable until completed or pushed forward.
- **Overview layout — SLOT (highlight + collection)**
  - A: Grouped chronological checklist / list with date headers and overdue banner (Apple Reminders, Todoist), fits action-oriented task completion where ticking items off is primary.
  - B: Month/week calendar grid paired with a day agenda or dose timeline (Google Calendar, Apple Health Medications), fits time-blocked schedules and visual density inspection across a week or month.
- **Series edit scope prompt — OPTION**
  - A: Three-way split prompt ("This event" / "This and following" / "All events") on edit or delete (Google Calendar), fits calendars where past history and future rules both matter.
  - B: Single-master edit with a separate "Complete forever" stop action (Todoist, Apple Reminders), fits lightweight checklists where editing the rule always applies forward and past completions live only in an activity log.

## Slot alternatives (mapped to our catalog)

### Screen 1: Upcoming schedule screen

- **header**
  - `Header` (`detail: brief`, `trail: badge`) — standard title + active count + primary "+" action; use for most mobile/web schedule apps (Apple Reminders, Todoist).
  - `Header` (`detail: full`, `trail: none`) + `Segmented` (`emphasis: quiet`) — view switcher (Today / Upcoming / All series); use when users alternate between daily execution and full-series management (Google Calendar, Todoist).
- **summary**
  - `Banner` (`tone: warn`, `lead: icon`, `trail: chevron`) — highlights overdue occurrences with a one-tap jump or reschedule; use when missed items need immediate recovery (Apple Reminders, Todoist).
  - `Streak` (`emphasis: normal`, `detail: brief`) — shows consecutive adherence days/cycles; use for routines and habit/medication schedules (Apple Health Medications).
  - `Stats` (`arrange: strip`, `figures: exact`, `labels: key`) — compact due / completed / skipped counts for the current cycle; use for compliance or care-plan dashboards (Apple Health Medications).
- **highlight**
  - `Calendar` (`aspect: wide`, `detail: brief`, `mark: highlight`) — month or week strip with dots on scheduled days; use when visual density across days matters (Google Calendar, Apple Health Medications).
  - `Card` (`emphasis: hero`, `detail: full`, `trail: badge`) — spotlights the single next due occurrence with countdown/window; use when one time-critical dose or event dominates the screen (Apple Health Medications).
- **collection**
  - `Checklist` (`group: dates`, `lead: check`, `trail: badge`, `detail: full`) — tappable check-off rows with recurrence icon/label and time; use for task-oriented repeating lists (Apple Reminders, Todoist).
  - `List` (`group: dates`, `lead: icon`, `trail: chevron`, `detail: full`) — rows opening an occurrence detail screen (where Taken / Skipped / Reschedule live); use when each occurrence has multiple possible outcomes (Apple Health Medications, Google Calendar agenda).
  - `Timeline` (`group: none`, `detail: full`, `lead: icon`, `trail: badge`) — vertical 24-hour scrollable day track with repeating task cards and distinct recurrence badges; use for daily routine planners, multi-dose schedules, and time-blocked calendars (Structured, Google Calendar, Apple Health Medications, Refero).
- **actions**
  - `Button` (`emphasis: hero`, `lead: icon`) — primary "New recurring schedule" trigger; use on mobile and web list views (Apple Reminders, Todoist, Google Calendar).
  - `FilterBar` (`arrange: strip`, `overflow: peek`) — quick filters by category, status (Overdue / Upcoming / Paused), or anchor type; use when managing dozens of active series (Todoist).

### Screen 2: Create / edit series rule screen

- **header**
  - `Header` (`detail: brief`, `trail: none`) — Cancel / Title / Save modal bar; use across all four apps.
- **facts**
  - `Field` (`detail: full`, `lead: icon`) — title, start date/time, or natural-language input with inline parsed cadence token highlighting; use for quick capture and basic metadata (Todoist, Apple Reminders).
  - `Choice` (`arrange: rows`, `trail: check`, `detail: brief`) — preset cadence list (Does not repeat, Daily, Weekdays, Weekly, Monthly, Custom) and anchor selector (Fixed calendar vs. After completion); use as the fast path before progressively disclosing custom controls in a popover or bottom `Sheet` (`detail: full`) so frequency and end-date options stay out of the way until needed (Apple Reminders, Google Calendar, Amie, Structured on Refero).
  - `MISSING:RecurrenceRule` — structured custom recurrence builder combining interval counter, frequency unit (day/week/month/year), multi-select weekday/monthday chips, anchor mode (`fixed | after_completion`), end condition (`never | on_date | after_count`), and a live plain-language preview of the next occurrences. Bindable data contract: `{ freq: 'daily'|'weekly'|'monthly'|'yearly', interval: number, byWeekday?: number[], byMonthDay?: number, anchor: 'fixed'|'after_completion', ends: { type: 'never'|'until'|'count', until?: string, count?: number } }`. Appears in Apple Reminders, Google Calendar, and Apple Health Medications; cannot be expressed cleanly as a single bindable control with existing primitives (`Choice` + `Chips` + `Counter` lack coupled validation and live preview).
- **context**
  - `Note` (`tone: neutral`, `detail: brief`) — plain-language preview of the next 2–3 generated dates (e.g., "Next: Tue May 12, Thu May 14"); use to prevent off-by-one or timezone surprises (Google Calendar, Todoist).
- **actions**
  - `Actions` (`arrange: rows`, `emphasis: hero`) — Save schedule and optional "Delete / Stop repeating"; use at the bottom of the rule editor.

### Screen 3: Occurrence detail & exception screen

- **header**
  - `Header` (`detail: full`, `trail: badge`) — occurrence title, scheduled date/time, and status pill (Due, Overdue, Taken, Skipped).
- **summary**
  - `KeyValue` (`arrange: rows`, `detail: full`, `labels: all`) — structured facts: Next due, Repeats (plain-language rule), Anchor (Fixed vs. After completion), Reminder / Follow-up; use for clear auditability (Apple Reminders, Google Calendar, Apple Health Medications).
- **actions**
  - `Actions` (`arrange: strip`, `emphasis: hero`) — primary outcome buttons: "Mark taken" / "Complete", "Skip", "Reschedule"; use when occurrences have explicit non-completion outcomes (Apple Health Medications, Todoist).
- **related**
  - `Timeline` (`detail: brief`, `lead: check`, `trail: badge`) — adherence/completion history for past cycles (Taken, Skipped, Missed with timestamps); use for medications, routines, and maintenance checks (Apple Health Medications).
  - `List` (`detail: brief`, `lead: icon`, `trail: value`, `overflow: peek`) — upcoming next 3–5 occurrences so the user sees the effect of an exception; use in calendars and task planners (Google Calendar, Todoist).

### Screen 4: Edit / stop series scope sheet

- **highlight**
  - `Sheet` (`detail: full`) wrapping `Choice` (`arrange: rows`, `lead: none`, `trail: check`) + `Actions` (`emphasis: hero`) — presents "This occurrence only", "This and following occurrences", and "All occurrences" with a concise consequence note; use whenever editing or deleting an existing series (Google Calendar, Apple Reminders).

## Motion

- **Confirm (completing or logging an occurrence — 60fps.design, Todoist, Structured):** Apps give an immediate tactile check/fill on the completed row, pause briefly so the user registers the action, then smoothly roll the row out or morph the card into its next scheduled cycle while surfacing a non-blocking Undo bar. Toggling repeat on a task card animates a crisp recurrence badge morph in place. Existing signature: `check_burst` (for the check-off confirmation) and `streak_flame` (when logging extends an adherence streak).
- **Rule disclosure & scope selection (60fps.design, Amie, Structured):** Expanding custom recurrence controls or prompting "This occurrence only" vs. "All future occurrences" uses spring-physics popovers or bottom-sheet slide-ups with orchestrated layout transitions as tasks morph into scheduled calendar blocks.
- **Hand-off (advancing to the next calendar day or opening a date's occurrences):** Switching dates on the calendar strip or expanding a day's agenda glides horizontally or unfolds the day's rows so spatial continuity is preserved. Existing signature: `calendar_sweep` (switching calendar periods/dates) and `day_unfold` (expanding a selected day's scheduled occurrences).
- **Refusal (invalid rule or read-only shared series):** Disabled Save button with an inline error message and subtle focus shift to the invalid field; no dramatic shake needed. Existing signature: `none`.

## Copy patterns

- **Titles:** "Schedule", "Upcoming", "Repeat", "Custom repeat", "Edit repeating item", "Occurrence history".
- **Primary action labels:** "New schedule", "Save schedule", "Mark complete", "Log as taken", "Skip this time", "Reschedule", "Apply change", "Stop repeating".
- **Empty lines:** "Nothing due today. Your next item is Tuesday at 9:00 AM." / "No repeating schedules yet. Set a cadence once and we will keep the next date ready."
- **Waiting / pending lines:** "Updating future occurrences…" / "Due at 8:00 AM — follow-up reminder in 30 min." / "Waiting for organizer to confirm new time."

## Edge cases

- **End-of-month clamping:** A monthly rule created on the 31st must handle February (28th/29th) and 30-day months gracefully—either clamping to the last day of the month or offering an explicit "Last day of the month" option without drifting subsequent months to the 28th.
- **Daylight Saving Time (DST) & timezone travel:** Wall-clock routines (e.g., "8:00 AM medication" or "9:00 AM standup") should stay at local wall-clock time across DST transitions; shared cross-timezone meetings must anchor to the organizer's timezone and display the participant's local equivalent.
- **First-occurrence split:** Selecting "This and following" on the very first occurrence of a series is equivalent to "All occurrences" and should be omitted to avoid creating an empty orphaned series.
- **Completing an occurrence early vs. late:** Under a fixed calendar anchor, completing early must advance to the next scheduled slot without skipping a cycle; under an after-completion anchor, completing early or late recalculates from today's actual completion date.
- **Bulk overdue backlog:** If a user ignores a daily recurring task for 14 days, the app should collapse or show a single overdue instance (not 14 stacked duplicate rows) with an option to complete once, skip to today, or pause the series.
- **Offline logging & conflict resolution:** Logging a dose or completing a task offline must queue locally with its device timestamp so the next occurrence calculates accurately once reconnected.
