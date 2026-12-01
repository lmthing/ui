# RecurrenceEditor

**Core, input.** Use to edit one structured repeating rule when changing its unit changes
which other controls are available. Do not use for preset-only repeat, one date or time, or
a fixed-unit count. Those fit Field, Chips or Choice.

## Public evidence and fit

- [Todoist scheduler](https://www.todoist.com/help/todoist/features/introduction-to-recurring-dates-YUYVJJAV):
  its custom repeat editor binds the anchor, interval, applicable days, and ending into one rule.
- [Apple Reminders guide](https://support.apple.com/guide/reminders/add-dates-or-locations-to-reminders-remnd4b206fb/mac):
  custom frequency changes the rest of the editor, for example an interval alone for daily,
  an interval and weekday choices for weekly, and weekday ordinal or dates for monthly.

Field's closed repeat kind offers common frequencies; its number kind covers an interval
in a known unit. Independent Field and Choice slots can collect isolated answers but do not
expose a single typed draft with dependent choices and one validated commit. Shared variant
axes change presentation, not the rule or the relations between fields. In this preset a
day-only custom interval uses Field; only offer this proposal when more structure is bound.

## Bindable contract

- **Settled inputs:** subject reference, existing rule or initial start date, local zone policy,
  supported units and exactly which patterns/anchors/end conditions the scheduler can execute.
  Do not offer unsupported controls or get bounds from Writer copy.
- **Draft fields:** positive integer interval; unit from supported units; anchor mode
  (scheduled date vs. completion); pattern for the chosen unit (none, nonempty unique weekdays
  for weeks, or calendar days vs. one weekday ordinal for months); optional end date on or after
  the start. Start and zone come from the binding. Validate rules atomically and discard
  incompatible subfields when switching unit. Do not invent a next date for a completion-based
  branch until an anchor exists.
- **Slots:** persistent rule heading, interval/unit controls, conditional day pattern, optional
  end setting, readable rule summary, error hint and one Apply action. Parent flow owns commit
  to the schedule and delivery permission.
- **States:** prefilled or new draft, editing, specific validation error with draft intact, and
  applied rule returned to the parent. If no compatible scheduler binding exists, don't offer
  it; permission refusal belongs to the parent.
- **Motion and accessibility:** no edit-time signature. Keep focus on the unit selector when its
  dependent fields change and announce the resulting requirements. Label weekday choices by
  full names for assistive tech, group related choices, expose selection textually, and make
  validation feedback readable without color or motion.
