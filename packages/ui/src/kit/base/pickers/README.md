# kit/base/pickers

Date and time pickers that a date or time field opens under itself. Depends on text, time and a11y.

Files: `KitTemporalPicker` (the flow: date, time, or date then time), `KitDatePicker` (month grid),
`KitTimePicker` (hours, day period, five-minute steps), `ChoiceRows`, `PickCell`, `PickButton`,
pure `calendar-math`, `temporal-value` and `reveal-picker` (scroll an opened picker into view) with tests,
and `index.ts`.

Cells and buttons here are local controls, never agent addresses: the picker hands one value to its
field, which writes it through its own `field` part like typing. Locale decides week start, 12 or 24
hours and every name (`Intl`); English words are in `lang/en/Field.ts` (`fieldPicker`).

Use this folder's `index.ts` door from other folders.
Use catalog tokens and roles, never raw presentation values.
