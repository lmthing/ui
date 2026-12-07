## Purpose

See the week's repeating classes and where to go for each period.

## Pick

A student's repeating week of class periods with subject, room and teacher. Not a one-day schedule (Timeline), staff shifts (Roster), bookable slots (Slots) or family events (Agenda).

## Writer

- Write periods within `days` and leave the flat `periods` prop null. Code fills flat periods when it binds a timetable to records.
- Write each scheduled weekday once. For each period, write a 24-hour start time and subject, with room, teacher and semantic tone if supplied. Leave selected_day null; it is for the locally selected view. Never write the current period.
- Leave detail null unless requested. For start times and subjects only, use detail "brief" and retain any rooms and teachers in the data.
