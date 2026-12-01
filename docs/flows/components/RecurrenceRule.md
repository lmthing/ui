# RecurrenceRule

## What it is

A structured custom-repeat builder combining a frequency unit (`daily`, `weekly`, `monthly`, `yearly`), an interval counter (`every N`), weekday or month-day selectors, an anchor mode (`fixed` calendar schedule vs. `after_completion`), an end condition (`never`, `on_date`, or `after_count`), and a live plain-language preview of upcoming occurrences.

## Where it is seen

| App | Platform | Source URL | Usage |
| --- | --- | --- | --- |
| Apple Reminders | iOS, macOS | https://support.apple.com/guide/iphone/make-reminders-iph88463e18/ios | Custom repeat builder with frequency, interval, weekday multi-select, and plain-language summary. |
| Google Calendar | Web, iOS, Android | https://support.google.com/calendar/answer/37115 | Custom recurrence dialog combining interval, frequency, weekday pills, and end condition (`Never`, `On date`, `After N occurrences`). |
| Apple Health (Medications) | iOS, watchOS | https://support.apple.com/en-us/105064 | Cyclical and fixed-day/interval repeat schedule editor for recurring doses. |
| Todoist | Web, iOS, Android | https://todoist.com/help/articles/introduction-to-recurring-due-dates-YUYVJJAV | Fixed calendar (`every`) vs. after-completion (`every!`) recurring anchor rules with live next-due preview. |

## Why nearest existing components and shared axes do not work

* **`Choice` + `Chips` + `Counter` (Core):** Composing three separate controls has no coupled cross-field validation (e.g., `byWeekday` only applies to `weekly`, `byMonthDay` to `monthly`), cannot serialize into one typed recurrence rule, and cannot compute a live deterministic preview of the next occurrences.
* **`Calendar` (Core):** Picks a single date or contiguous date range, not a repeating rule with intervals and anchor modes.
* **`Availability` (`booking` pack):** Defines weekly host working hours/windows for booking slots, not item-level repeat rules with `after_completion` anchors and end counts.
* **Shared variant axes:** No shared axis adds recurrence-rule grammar or live next-date calculation to `Calendar` or `Choice`.

## Data contract

* **Required fields:**
  * `freq`: `"daily" | "weekly" | "monthly" | "yearly"`
  * `interval`: positive integer (`number`, `>= 1`, default `1`)
  * `anchor`: `"fixed" | "after_completion"` (default `"fixed"`)
  * `ends`: `{ type: "never" } | { type: "until"; until: string } | { type: "count"; count: number }`
* **Optional fields:**
  * `byWeekday`: array of weekday indices `0..6` (only when `freq === "weekly"`)
  * `byMonthDay`: day of month `1..31` (only when `freq === "monthly"`)
  * `startDate`: settled ISO date used to compute the live preview of the next 2–3 occurrences (`string`)
  * `allowAfterCompletion`: whether the host supports `after_completion` anchoring (`boolean`)
* **Settled data requirement:** `startDate` (when provided) must be settled; the preview dates and plain-language summary (e.g., `"Every 2 weeks on Mon, Thu · Next: Dec 4, Dec 7"`) are computed deterministically by code from the rule.
* **When it must NOT be offered:**
  * For one-off date or appointment booking (use `Calendar` or `Slots`).
  * When an app only needs 2–3 fixed presets (`Daily`, `Weekly`, `Monthly`) with no custom interval/weekday/end-condition editing (use `Choice`).

## Placement and pick line

* **Placement:** Core (`packages/ui/src/components/RecurrenceRule.tsx`) — used across unrelated domains (plant care in Ledge, dog walks in Trot, medication schedules, calendar events, chores, bills, maintenance).
* **Pick:** Configure a custom repeating schedule with interval, frequency, weekdays/month-day, fixed vs. after-completion anchor, end condition, and live next-occurrence preview. Not a single-date picker (`Calendar`), weekly bookable hours (`Availability`), or simple preset radio buttons (`Choice`).

## Slots

* `collection` / `facts` (Custom recurrence configuration screen or sheet in `recurring_schedule`)
* `context` (inline schedule editor in a task, medication, or care-plan form)

## Research records that use it

* [recurring_schedule.md](../research/recurring_schedule.md)

## States, motion and accessibility

* **States:**
  * `filled`: active frequency, interval stepper, conditional weekday/month-day chips, anchor toggle (if `allowAfterCompletion`), end-condition picker, and live plain-language preview strip at the bottom.
  * `error`: inline validation if `byWeekday` is empty for a weekly rule, `until` is before `startDate`, or `count < 1`, preventing invalid rule submission without resetting other fields.
  * `waiting`: locks controls while saving rule edits (e.g., applying a series split).
* **Motion:** Local `KitMotion` reveal when switching between `weekly` / `monthly` sub-controls or revealing the `until` date / `count` input; instant cut under reduced motion. No signature animation.
* **Accessibility:** Weekday pills use `aria-pressed` with full weekday names (`Monday`, not `M`); interval stepper announces `"Every 2 weeks"`; live preview region uses `aria-live="polite"` so screen-reader users hear the updated schedule summary after any change.
