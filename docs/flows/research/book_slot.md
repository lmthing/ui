# Book a slot (book_slot)

Job: Reserve a specific future time window with a person, service, or venue and receive a confirmed booking record. Roles: Booker (client, patient, guest, attendee), Host (provider, staff member, restaurant host, clinic coordinator).

## References

| App | Platform | Source URL | What we looked at |
| --- | --- | --- | --- |
| Cal.com | Web / Mobile web | https://cal.com/docs/api-reference/v2/bookings/confirm-a-booking | Four-step scheduling flow (event type, date, timezone-aware time slot, attendee form), instant vs. "Requires confirmation" host approval queue. |
| Fresha | iOS / Android / Web | https://www.fresha.com/help-center | Multi-service menu selection, staff picker with auto-assign option, real-time shift availability, card-capture / deposit cancellation protection, and staff calendar booking. |
| Zocdoc | iOS / Android / Web | https://help.zocdoc.com | Provider search with insurance filter, new vs. returning patient and visit-reason gating, live slot grid, mid-flow account handoff, and clinical intake / confirmation. |
| OpenTable | iOS / Android / Web | https://support.opentable.com/s/article/Offer-your-waitlist-online | Party-size and 15-minute pacing slot grid, guest contact and dietary notes, instant reservation confirmation, and fallback to Notify Me / online waitlist when full. |
| OpenTable (App Store) | iOS | https://apps.apple.com/app/opentable-restaurant-bookings/id296581815 | Shipped iOS booking screens: real-time date/time/party-size search, Notify Me cancellation alerts, in-app dietary messaging, and reservation modification. |
| Fresha for Customers (App Store) | iOS | https://apps.apple.com/app/fresha-for-customers/id1304963878 | Shipped iOS salon/wellness booking screens: live stylist availability calendars, off-peak/last-minute discount badges, instant confirmation, and map directions. |
| Zocdoc (App Store) | iOS | https://apps.apple.com/app/zocdoc-find-and-book-doctors/id372435575 | Shipped iOS healthcare booking screens: specialty/insurance/gender/rating filters, in-person vs. telehealth slot toggles, and pre-visit digital intake. |
| Refero (Booking patterns) | Web / iOS | https://refero.design | Curated booking and scheduling UI screens (Calendly, Acuity Scheduling, TidyCal, Fresha) covering calendar range/availability states and date-time pickers. |
| 60fps.design | iOS / Web | https://60fps.design | Real-world calendar-scrubbing and time-navigation micro-interactions (e.g., uCal date/time scrubbing physics and sheet transitions). |

## Common flow

### Booker role

1. **Choose what and who (Scope)** — Shown top to bottom: page header with business/provider identity, optional filter or party-size control, service/visit-reason/event-type list (with duration and price where relevant), and optional staff/provider picker (with an "Any available" choice). Primary action: select service (and optionally staff) to continue. Next: advances to date and time selection. (Skipped when entering via a single-service direct link, as in Cal.com.)
2. **Pick date and time (Slot selection)** — Shown top to bottom: header with chosen service summary, month or week calendar strip highlighting days with openings, timezone or duration indicator, and available time slots grouped or laid out in a grid/list. Primary action: tap an open time slot (or join the waitlist if none are free). Next: advances to details and confirmation, or opens an account sign-in gate first (Zocdoc).
3. **Enter details and review (Confirm)** — Shown top to bottom: header, pinned summary of service, provider, date, time, and price/deposit, required contact or intake fields (name, email/phone, notes, patient/guest questions), and cancellation policy or deposit notice. Primary action: confirm booking (or submit request when host approval is required). Next: writes the booking and opens the confirmation receipt.
4. **Confirmation receipt (Booked)** — Shown top to bottom: success confirmation banner or card (or pending-approval receipt), full appointment card with date, time, location, and host, and follow-up actions (add to calendar, reschedule, cancel, view upcoming). Primary action: done / add to calendar. Next: exits to upcoming appointments or home.

### Host role

1. **Set availability and rules (Hours)** — Shown top to bottom: header, weekly working-hours editor with day toggles and start/end windows, and rule summary (buffer times, notice thresholds, instant vs. approval-required policy). Primary action: save availability. Next: updates live bookable slots immediately.
2. **Manage schedule and pending requests (Agenda & queue)** — Shown top to bottom: header with date switcher, day/week agenda of booked and open slots, and a pending-approval queue when manual confirmation is enabled (Cal.com). Primary action: tap a pending request to confirm or decline, or tap an open slot to book a walk-in/phone client (Fresha). Next: transitions pending bookings to confirmed (sending the invite) or declined (releasing the slot).

## States

- **Empty**
  - *Booker*: No open slots on the selected date — shows a clear "No times available" message with a one-tap jump to the next available date (Cal.com, Zocdoc) or a waitlist / Notify Me prompt (OpenTable). No upcoming bookings shows an empty prompt to book a first appointment.
  - *Host*: Open day with zero bookings shows the day's available window and an action to add a manual booking or share the booking link.
- **Waiting**
  - *Booker*: Skeleton or loading state while live calendar/EHR availability refreshes after changing date, party size, or staff; after submitting an approval-required booking, shows a persistent "Pending host confirmation" hand-off state with the held slot details (Cal.com).
  - *Host*: Syncing external calendars or refreshing incoming requests shows a subtle progress indicator without clearing the visible agenda.
- **Error**
  - *Booker*: Validation errors inline on missing/malformed email, phone, or required intake fields; network failure on submission keeps form inputs intact with a retry action.
  - *Host*: Calendar sync disconnect or failed save shows an inline error banner with a reconnect/retry button.
- **Refusal**
  - *Booker*: Slot taken between selection and submission (race condition) — explains that the chosen time is no longer free and returns the booker to the slot picker with fresh availability rather than wiping their entered details. Policy refusal (e.g., inside minimum notice window, card declined for deposit, or provider not accepting new patients) explains the constraint and offers the nearest valid alternative.
  - *Host*: Declining a pending request prompts for an optional reason/note, releases the held slot back to inventory, and notifies the booker.
- **Success**
  - *Booker*: Immediate confirmation state showing a reference/summary card, calendar invite dispatch notice, and reschedule/cancel links.
  - *Host*: Slot locks onto the live agenda with a brief confirmation cue and updated daily booking count.

## Where apps differ and why

- **Scope before time vs. time first**: A: Service and staff selection come before the calendar (Fresha, Zocdoc), fits when duration and provider shifts determine which slots exist; B: Date and time appear immediately on screen 1 (Cal.com direct link, OpenTable), fits when the event type or table turn-time is already fixed or controlled by a compact top filter. — **OPTION**
- **Time slot presentation**: A: Compact multi-column grid of pill buttons (OpenTable, Zocdoc, Fresha), fits when many 15–30 minute slots exist per day and scanning density matters; B: Single-column vertical list with explicit duration or timezone context (Cal.com), fits when slots are longer meetings or cross-timezone clarity is critical. — **SLOT** (`collection` on Slot selection)
- **Date navigation**: A: Full month grid showing available days at a glance (Cal.com), fits when bookings span weeks or months ahead; B: Compact horizontal week strip above the slot list (Fresha, Zocdoc, OpenTable), fits when most bookings happen within the next 7–14 days and vertical space on mobile is tight. — **SLOT** (`highlight` on Slot selection)
- **Instant confirmation vs. host approval**: A: Booking confirms immediately on submit (Fresha, Zocdoc, OpenTable, Cal.com default), fits when inventory is authoritative and low-friction conversion matters; B: Booking enters an unconfirmed queue until the host approves or declines (Cal.com "Requires confirmation"), fits when hosts screen leads, vet clinical fit, or gate last-minute requests. — **OPTION**
- **Full-day fallback**: A: Jump-to-next-available-date button (Cal.com, Zocdoc), fits when the booker is flexible on day; B: Join waitlist / Notify Me alert for the desired window (OpenTable), fits when demand is peak-time constrained (e.g., Friday dinner) and cancellations are common. — **OPTION**
- **Account & payment gating**: A: Guest checkout with name and email only (Cal.com), fits low-stakes meetings; B: Mandatory account sign-in and demographic/insurance intake (Zocdoc) or card-on-file cancellation protection / deposit (Fresha), fits regulated healthcare or high no-show-cost services. — **OPTION**

## Slot alternatives (mapped to our catalog)

### Booker — Step 1: Choose what and who (Scope)
- `header`
  - `Header` (`emphasis: normal`, `detail: brief`) — standard screen title and business/host subtitle (Cal.com, Fresha, Zocdoc).
  - `Profile` (`lead: avatar`, `detail: brief`) — when booking directly with a named solo provider or doctor (Zocdoc, Cal.com).
- `context`
  - `Counter` (`figures: exact`) — party size stepper for table or group bookings (OpenTable).
  - `FilterBar` (`arrange: strip`, `overflow: peek`, `detail: brief`) — insurance, location, specialty, provider gender/rating, and in-person vs. telehealth mode filters before picking a provider (Zocdoc iOS).
  - `Chips` (`arrange: strip`, `overflow: peek`) — quick category filter over a long service menu (Fresha).
- `collection`
  - `ServiceMenu` (`detail: full`, `trail: chevron`) — multi-service list with duration and price (Fresha).
  - `Choice` (`arrange: rows`, `lead: check`) — structured visit-reason or event-type selector (Zocdoc, Cal.com).
  - `List` (`arrange: rows`, `trail: chevron`, `group: sections`) — grouped services or appointment types when custom metadata is needed (Fresha, Zocdoc).
- `related`
  - `StaffPicker` (`arrange: strip`, `lead: avatar`, `overflow: peek`) — horizontal provider selector with an "Any available" option (Fresha).
  - `People` (`arrange: rows`, `lead: avatar`, `trail: chevron`) — full provider cards when credentials or roles matter (Zocdoc).
- `actions`
  - `Actions` (`emphasis: normal`) — continue to date/time when multi-select services are enabled (Fresha).

### Booker — Step 2: Pick date and time (Slot selection)
- `header`
  - `Header` (`emphasis: normal`, `detail: brief`) — step title with selected service/staff subtitle (Fresha, Zocdoc).
- `summary`
  - `Appointment` (`detail: brief`, `emphasis: quiet`) — compact recap of the chosen service, duration, and provider (Fresha).
  - `KeyValue` (`labels: key`, `detail: brief`) — compact party size, duration, and timezone readout (OpenTable, Cal.com).
- `highlight`
  - `Calendar` (`aspect: wide`, `detail: brief`) — horizontal week strip or month grid with distinct visual states for available, booked, and blocked dates (Cal.com, Fresha, Zocdoc, OpenTable, Refero Booking patterns).
  - `Banner` (`tone: good`, `emphasis: quiet`, `detail: brief`) — off-peak or last-minute discount callout above discounted time slots (Fresha iOS).
- `collection`
  - `Slots` (`arrange: grid`, `detail: brief`) — dense pill grid of open/taken times with duration and timezone (OpenTable, Zocdoc, Fresha).
  - `Slots` (`arrange: rows`, `detail: full`) — vertical list of time slots for cross-timezone meetings (Cal.com).
  - `SlotAgenda` (`detail: full`, `group: dates`) — session-oriented schedule when slots are named classes with capacity and instructor (class/studio bookings).
- `related`
  - `Waitlist` (`emphasis: normal`, `tone: neutral`) — join waitlist / Notify Me card when all slots are taken (OpenTable).
- `actions`
  - `Button` (`emphasis: hero`) — confirm chosen slot or jump to next available date (Fresha, Cal.com).

### Booker — Step 3: Enter details and review (Confirm)
- `header`
  - `Header` (`emphasis: normal`, `detail: brief`) — "Confirm booking" or "Your details" (Cal.com, Fresha, Zocdoc, OpenTable).
- `summary`
  - `Appointment` (`detail: full`, `emphasis: normal`) — full summary of service, host, date, time, duration, and price (Fresha, Zocdoc).
  - `Card` (`detail: full`, `media: thumb`) — venue/provider recap with selected slot and party size (OpenTable).
- `highlight`
  - `Timer` (`emphasis: quiet`, `tone: warn`) — short slot-hold countdown during checkout when inventory is contested (OpenTable).
  - `SignInOptions` (`emphasis: normal`) — mid-flow account gate before patient intake (Zocdoc).
- `collection`
  - `Field` (`detail: full`) — contact inputs (name, email, phone) and optional notes/dietary requests (Cal.com, OpenTable, Fresha).
  - `Choice` (`arrange: rows`, `lead: check`) — new vs. returning patient or booking-for-self/other toggle (Zocdoc).
  - `Checklist` (`lead: check`) — explicit agreement to cancellation/no-show terms or prep requirements (Fresha, Zocdoc).
- `facts`
  - `Amount` (`figures: exact`, `emphasis: normal`) — upfront deposit or total due breakdown (Fresha).
  - `Banner` (`tone: warn`, `emphasis: quiet`) — cancellation window and late-fee policy notice (Fresha, OpenTable).
- `actions`
  - `Actions` (`emphasis: hero`) — primary "Confirm booking" / "Request booking" and secondary "Back" (Cal.com, Fresha, Zocdoc, OpenTable).

### Booker — Step 4: Confirmation receipt (Booked)
- `header`
  - `Header` (`emphasis: quiet`, `detail: brief`) — booking reference or confirmation title (Cal.com, OpenTable).
- `highlight`
  - `Success` (`emphasis: hero`, `tone: good`) — instant booking confirmation state (Fresha, Zocdoc, OpenTable, Cal.com).
  - `HandoffReceipt` (`detail: full`, `emphasis: hero`) — pending host-approval receipt showing `waiting` phase and reference (Cal.com "Requires confirmation").
- `summary`
  - `Appointment` (`detail: full`, `emphasis: normal`) — saved appointment details with status badge (Fresha, Zocdoc, Cal.com).
- `facts`
  - `KeyValue` (`labels: key`, `detail: full`) — confirmation code, location/meeting link, and cancellation deadline (Cal.com, OpenTable).
  - `Note` (`emphasis: quiet`) — host preparation instructions or arrival note (Zocdoc, Fresha).
- `actions`
  - `Actions` (`emphasis: normal`, `lead: icon`) — "Add to calendar", "Get directions", "Message host", "Reschedule", and "Cancel" actions (Cal.com, Fresha iOS, Zocdoc, OpenTable iOS).

### Host — Step 1: Set availability and rules (Hours)
- `header`
  - `Header` (`emphasis: normal`, `detail: brief`) — "Availability" or "Working hours" (Cal.com, Fresha).
- `collection`
  - `Availability` (`detail: full`) — weekly day-by-day on/off toggles and open/close hours (Cal.com, Fresha).
- `facts`
  - `KeyValue` (`labels: key`, `detail: brief`) — buffer time, minimum notice, and confirmation policy summary (Cal.com).
- `actions`
  - `Button` (`emphasis: hero`) — save schedule changes (Cal.com, Fresha).

### Host — Step 2: Manage schedule and pending requests (Agenda & queue)
- `header`
  - `Header` (`emphasis: normal`, `detail: brief`) — host schedule title with current date (Cal.com, Fresha).
- `context`
  - `Segmented` (`emphasis: normal`) — switch between "Upcoming", "Unconfirmed", and "Past" (Cal.com).
  - `Calendar` (`aspect: wide`, `detail: brief`) — date strip to jump across days (Fresha).
- `collection`
  - `SlotAgenda` (`detail: full`, `group: dates`) — chronological day view of booked and open slots with assignee and status (Fresha, Cal.com).
  - `WorkQueueRow` (`detail: full`, `trail: badge`) — pending booking requests awaiting approve/decline decision (Cal.com).
  - `List` (`arrange: rows`, `group: dates`, `trail: badge`) — compact list of upcoming reservations and waitlist entries (OpenTable).
- `actions`
  - `Actions` (`emphasis: normal`) — "Confirm" / "Decline" on a pending request or "New booking" for walk-ins (Cal.com, Fresha).

## Motion

- **Date switch & slot refresh**: Good apps slide the day strip with spring-damped scrubbing physics (as seen in `60fps.design` calendar/time-navigation shots like uCal) and reveal the new day's slots in a brisk, low-amplitude cascade so the booker feels availability is live. Filter and date-picker drawers slide up as rubber-banding bottom sheets with subtle backdrop blur. Fits `calendar_sweep` (changing date range) and `day_unfold` (revealing the day's slots).
- **Slot hold countdown**: When a slot is temporarily held during checkout, a subtle steady indicator shows remaining time without pulsing aggressively. Fits `timer_spin` (or `none` for static text countdowns).
- **Confirm / booking success**: Pressing confirm transitions cleanly into the receipt with a decisive checkmark or confirmation burst. Fits `check_burst`.
- **Host approval hand-off**: When a pending request lands in the host's queue or flips from pending to confirmed, the new item settles into the list without jarring layout jumps. Fits `record_arrive`.
- **Refusal / slot taken**: Stale-slot refusal uses a brief, calm inline alert and returns focus to the refreshed slot grid; no celebratory or aggressive shake motion. Fits `none`.

## Copy patterns

- **Titles**: "Choose a service", "Pick a date and time", "Review and confirm", "You're booked", "Request sent", "Pending requests".
- **Primary action labels**: "Choose time", "Continue", "Confirm booking", "Request booking", "Join waitlist", "Notify me", "Approve", "Add to calendar".
- **Empty lines**: "No open times on this day — try the next available date.", "All tables are booked for this window. Join the waitlist to be alerted if one opens.", "No upcoming bookings yet."
- **Waiting lines**: "Checking live availability…", "Holding this time while you finish…", "Waiting for host confirmation. We'll notify you as soon as they respond."

## Edge cases

- **Timezone mismatch**: Booker and host are in different timezones (Cal.com) — always render slots in the booker's detected local timezone with an explicit timezone label and switcher, and store UTC timestamps so DST transitions do not shift the booked hour.
- **Double-booking race**: Two bookers select the same last open slot concurrently — the second submit must fail gracefully, preserve entered contact/intake fields, and highlight remaining nearby slots.
- **Multi-service sequencing**: A client books multiple services back-to-back (Fresha) — total duration is summed and contiguous availability across one or more assigned staff members must be verified before showing a slot.
- **Booking for someone else**: A parent or caregiver books for a dependent (Zocdoc) — contact/confirmation recipient may differ from the named attendee/patient.
- **Late reschedule or cancellation**: Booker attempts to cancel inside the penalty window (Fresha, OpenTable) — surface the exact fee or deposit forfeiture before confirming cancellation.
- **Requires-confirmation expiry**: A host never responds to a pending request before the slot time passes (Cal.com) — auto-expire the pending hold and notify the booker so the slot does not stay ambiguously pending.
