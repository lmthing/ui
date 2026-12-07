## Purpose

Group the family's events by date across multiple days, showing who attends each.

## Pick

The family's next seven days grouped by date: each day heading has timed or all-day events and each event's attendees. This multi-day family week belongs here, not Timeline: Timeline/hours is one day and has no per-event attendees. Not a month of marked dates (Calendar) or class timetables (Timetable).

## Writer

- Write the grouped `days` form and a `goto` for adding an event. Leave `entries` null; code supplies that flat form from records.
- days holds 1–7 dates with 1–6 events each. Each event has 1–4 who labels; use ["Everyone"] for the whole family. Omit time for an all-day event. Code computes conflicts.
- Use group "none" only when asked to hide day headings. Keep the dates in days.
