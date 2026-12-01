# Check in (check_in)

Job: Verify an expected arrival against an existing booking, ticket, or roster and record admission for both the arriving person and the host. Roles: Guest (attendee, passenger, member, patient), Staff (door scanner, front desk, gate agent, studio host), Kiosk (self-service lobby station).

## References

| App | Platform | Source URL | What we looked at |
| --- | --- | --- | --- |
| Eventbrite Organizer | iOS / Android | https://www.eventbrite.com/help/en-us/articles/686063/check-in-attendees-at-your-event-with-the-eventbrite-app-for-organizers/ | Camera QR scanning with instant valid/duplicate/invalid feedback, manual name/email/order search with swipe-to-check-in, scan-mode toggles (check in / check out / validate only), and offline sync. |
| Apple Wallet & United Airlines | iOS / watchOS | https://support.apple.com/en-us/102553 | Pre-arrival in-app check-in declarations (bags, security, seats), boarding pass handoff to Apple Wallet, quick lock-screen access, high-contrast scannable code, and "See agent" restriction fallback. |
| ClassPass | iOS / Android | https://help.classpass.com/hc/en-us/articles/360010077974-How-do-late-cancel-and-missed-reservation-fees-work | Time-gated check-in button appearing ~15 minutes before class start, front-desk verification and studio QR scan, "How to prepare" arrival notes, and strict late-arrival / no-show fee boundaries. |
| Mindbody Check-In | iOS / Android tablet & Web | https://support.mindbodyonline.com/s/article/Mindbody-Check-in-app | Standalone tablet self-check-in kiosk (tap name or scan barcode), look-ahead window gating, remaining session-pack credit display, and real-time front-desk class roster reconciliation. |
| Eventbrite Organizer (App Store) | iOS | https://apps.apple.com/us/app/eventbrite-organizer/id894799042 | Shipped iOS door-check-in screens: rapid camera ticket scanning, live attendance tallies, and real-time order lookup. |
| United Airlines (App Store) | iOS | https://apps.apple.com/us/app/united-airlines/id443355792 | Shipped iOS travel check-in screens: pre-arrival flight check-in, digital boarding pass issuance, bag management, and live flight/gate status updates. |
| ClassPass (App Store) | iOS | https://apps.apple.com/us/app/classpass-fitness-spa-salon/id486548723 | Shipped iOS studio pass and reservation screens: credit-based class bookings, upcoming session cards, and arrival check-in prompts. |
| Mindbody (App Store) | iOS | https://apps.apple.com/app/mindbody-fitness-wellness/id689501300 | Shipped iOS member pass and class reservation screens paired with front-desk check-in rosters. |
| Refero (Booking & Confirmation patterns) | Web / iOS | https://refero.design | Curated travel and event confirmation screens (Trip.com, Omio, Airbnb) showcasing digital ticket headers, barcode/QR code placement, and admission status cards. |
| 60fps.design | iOS / Web | https://60fps.design | Real-world ticket unrolling, boarding-pass card reveal, and scan-state transition micro-interactions. |

## Common flow

### Guest role

1. **Open upcoming pass or reservation (Ready to check in)** — Shown top to bottom: header with event/flight/class title, time-until-start or check-in window status, reservation summary (date, time, venue/gate/studio), and preparation or arrival instructions. Primary action: tap "Check in" (when the check-in window is open) or "Show pass". Next: opens pre-check-in declarations if required, or goes directly to the scannable pass.
2. **Complete pre-check-in steps (Prepare, optional)** — Shown top to bottom: header, short checklist of required acknowledgments or selections (bag count, security/health attestation, seat/spot confirmation, as in United Airlines). Primary action: confirm and generate pass. Next: issues the active pass and marks the guest ready for arrival.
3. **Present pass or confirm arrival (At the door)** — Shown top to bottom: high-contrast scannable QR/barcode card with guest name, ticket/seat/boarding details, brightness boost toggle, and optional "Add to Wallet" action (Apple Wallet, Eventbrite, ClassPass). Primary action: present code to staff/scanner or tap self-check-in button inside the arrival window. Next: transitions to the checked-in confirmation state.
4. **Checked-in confirmation (Admitted)** — Shown top to bottom: clear checked-in status badge with timestamp, assigned room/seat/gate or studio instructions, and remaining pass/pack balance if relevant. Primary action: done / view schedule or gate info. Next: returns to event/trip/studio home.

### Staff role

1. **Select session or door (Context)** — Shown top to bottom: header, active event/class/flight selector (especially for multi-session or recurring events, as in Eventbrite Organizer and Mindbody), and live arrival count vs. capacity. Primary action: open the check-in door or class roster. Next: enters active scanning or roster mode.
2. **Scan or look up arrival (Verify)** — Shown top to bottom: live arrival tally bar, camera viewfinder for continuous QR/barcode scanning (Eventbrite Organizer) paired with a search bar and filterable attendee/class roster (Mindbody, Eventbrite Organizer). Primary action: scan a presented code, or search by name/email/order number and tap/swipe "Check in". Next: validates the record and shows an immediate pass/fail verdict without leaving the screen.
3. **Resolve exceptions (Handle edge cases)** — Shown top to bottom: clear verdict banner (already checked in with prior timestamp, wrong session, unpaid/expired pack, or not found) plus quick resolution actions (check in anyway, switch session, add walk-in / door sale, or undo check-in). Primary action: resolve or dismiss to scan the next guest. Next: returns immediately to the scanner or roster.

### Kiosk role

1. **Identify yourself (Lookup)** — Shown top to bottom: welcome header with current/upcoming class or appointment list, search input (name, phone, or member ID) or barcode scan prompt (Mindbody Check-In). Primary action: tap own name or scan key tag / phone pass. Next: confirms identity and matching session.
2. **Confirm check-in (Auto-reset)** — Shown top to bottom: confirmation message, session details, and remaining membership/pack credits (Mindbody). Primary action: done (or auto-resets after a few seconds for the next person in line). Next: returns to the idle lookup screen.

## States

- **Empty**
  - *Guest*: No check-ins available right now — shows upcoming bookings with when each check-in window opens, or a prompt to book/find a reservation.
  - *Staff*: Zero arrivals yet (doors just opened) shows `0 / N` expected and an active scanner/roster ready for the first guest; empty search returns "No matching guest" with an action to add a walk-in or check another session.
- **Waiting**
  - *Guest*: Before the check-in window opens (e.g., >24h before a flight or >15m before a ClassPass class), the primary check-in button is disabled or replaced by a countdown to when check-in opens.
  - *Staff*: Offline mode (Eventbrite Organizer) shows a calm "Offline — syncing locally" banner while continuing to accept scans against the cached roster, queuing updates until connectivity returns.
- **Error**
  - *Guest*: Unreadable code or expired session token shows a retry/refresh pass action and displays the fallback human-readable booking/order number for manual lookup.
  - *Staff*: Camera permission denied or scanner disconnected falls back cleanly to the manual search and roster list with a prompt to re-enable camera access.
- **Refusal**
  - *Guest*: Late-arrival cutoff passed (ClassPass), document/ID verification required at desk ("See agent" in United Airlines), or expired/empty session pack (Mindbody) — explains why self-check-in is blocked and gives the exact next step (see front desk, contact agent, or buy a drop-in).
  - *Staff*: Duplicate scan ("Already checked in at 18:42"), wrong date/time slot, or refunded/cancelled ticket — displays a high-contrast warning/bad verdict with the exact reason so staff can decide in under two seconds without holding up the line.
- **Success**
  - *Guest*: Pass updates to "Checked in" with timestamp and next-step wayfinding (gate, room, mat/bike number).
  - *Staff*: Brief green confirmation toast/banner with guest name and ticket tier (e.g., VIP / General), increments the arrival counter, and stays ready for the next scan immediately.

## Where apps differ and why

- **Guest-initiated vs. staff-verified check-in**: A: Guest taps a time-gated button or kiosk name to self-check-in (ClassPass, Mindbody Check-In), fits when trust is high and front-desk throughput matters; B: Staff must scan a cryptographic/unique code or verify identity before admission is recorded (Eventbrite Organizer, United Airlines gate), fits when capacity, security, or paid ticket fraud prevention matters. — **OPTION**
- **Primary staff input mode**: A: Camera-first QR scanner with search tucked beneath or beside it (Eventbrite Organizer), fits high-throughput doors where most guests hold digital tickets; B: Roster-first list with tap/swipe check-in and optional barcode scan (Mindbody front desk), fits small classes or clinics where staff greet regulars by name. — **SLOT** (`highlight` and `collection` on Staff Verify)
- **Pass presentation**: A: Dedicated event/boarding ticket card with seat/gate/section metadata and scannable code (Apple Wallet / United, Eventbrite), fits assigned-seat venues and transit; B: Member pass card with balance/expiry, ID, and scanner brightness boost (Mindbody branded app, loyalty/gym passes), fits recurring memberships and multi-visit packs. — **SLOT** (`highlight` on Guest At the door)
- **Check-in window gating**: A: Opens 24 hours ahead with remote declarations (United Airlines), fits multi-step travel where seat/bag prep happens before arriving at the venue; B: Opens 10–30 minutes before start time (ClassPass, Mindbody look-ahead window), fits physical attendance verification at the door. — **OPTION**
- **Multi-guest / group handling**: A: Individual pass per person that must be swiped through and scanned separately (Apple Wallet / United, Eventbrite), fits per-person seat/security verification; B: Single party check-in on one order or family row (restaurants, family clinics), fits shared-table or guardian arrivals. — **OPTION**
- **Scan action mode**: A: Single-purpose check-in only (Mindbody, ClassPass), fits one-way class entry; B: Switchable check-in, check-out, and validate-only modes (Eventbrite Organizer), fits multi-day conferences or re-entry venues tracking live occupancy. — **OPTION**

## Slot alternatives (mapped to our catalog)

### Guest — Step 1: Open upcoming pass or reservation (Ready to check in)
- `header`
  - `Header` (`emphasis: normal`, `detail: brief`) — reservation or event title and venue subtitle (United, ClassPass, Eventbrite).
- `highlight`
  - `Timer` (`emphasis: normal`, `tone: neutral`) — countdown until check-in window opens or class/boarding starts (ClassPass, United).
  - `Banner` (`tone: good`, `emphasis: normal`) — "Check-in is open" status cue once inside the arrival window (United, ClassPass).
  - `Banner` (`tone: neutral`, `emphasis: quiet`, `lead: icon`) — live flight, gate, or studio schedule update strip surfaced above the upcoming pass (United Airlines iOS).
- `summary`
  - `Appointment` (`detail: full`, `emphasis: normal`) — upcoming class or appointment details with host and time (ClassPass, Mindbody).
  - `Ticket` (`detail: brief`, `emphasis: normal`) — compact event/flight summary prior to full pass expansion (Eventbrite, United).
- `facts`
  - `Note` (`emphasis: quiet`) — "How to prepare" studio or arrival instructions (ClassPass).
  - `KeyValue` (`labels: key`, `detail: brief`) — gate, terminal, room, or late-arrival cutoff (United, ClassPass).
- `actions`
  - `Button` (`emphasis: hero`) — "Check in" or "Open pass" (ClassPass, United, Eventbrite).

### Guest — Step 2: Complete pre-check-in steps (Prepare, optional)
- `header`
  - `Header` (`emphasis: normal`, `detail: brief`) — "Before you check in" (United).
- `collection`
  - `Checklist` (`lead: check`, `detail: full`) — security, hazmat, or health/waiver acknowledgments (United, clinics).
  - `Choice` (`arrange: rows`, `lead: check`) — bag count or arrival preference selection (United).
- `actions`
  - `Actions` (`emphasis: hero`) — "Confirm and get pass" and "Back" (United).

### Guest — Step 3: Present pass or confirm arrival (At the door)
- `header`
  - `Header` (`emphasis: quiet`, `detail: brief`) — pass title and venue/gate (Eventbrite, Apple Wallet).
- `highlight`
  - `Ticket` (`detail: full`, `emphasis: hero`) — admission pass with centered high-contrast scannable QR/barcode block, holder name, ticket number, section/row/seat, and live admission status badge (Eventbrite, United, Refero confirmation/ticket patterns).
  - `PassCard` (`detail: full`, `emphasis: hero`) — issuer/member pass with QR/barcode quiet zone, scanner brightness boost (`bright`), membership balance/expiry, and facts (Apple Wallet, Mindbody iOS).
- `facts`
  - `KeyValue` (`labels: key`, `detail: brief`) — fallback confirmation/order number for manual lookup if scanning fails (Eventbrite, United).
  - `SessionPack` (`detail: brief`) — remaining class credits on a bundle/pack (Mindbody, ClassPass).
- `actions`
  - `Actions` (`emphasis: normal`) — "Add to Wallet", "Check in now", or "Show brightness" (Apple Wallet, United, ClassPass).

### Guest — Step 4: Checked-in confirmation (Admitted)
- `header`
  - `Header` (`emphasis: quiet`, `detail: brief`) — "Checked in" with event/class name (ClassPass, United).
- `highlight`
  - `Success` (`emphasis: hero`, `tone: good`) — arrival confirmed with timestamp (ClassPass, Mindbody).
  - `HandoffReceipt` (`detail: full`, `emphasis: normal`) — recorded arrival hand-off showing `received` phase and time (Eventbrite, clinic/studio desk).
- `facts`
  - `KeyValue` (`labels: key`, `detail: full`) — assigned room, seat, boarding group, or instructor (United, ClassPass).
- `actions`
  - `Button` (`emphasis: normal`) — "Done" or "View schedule" (Eventbrite, ClassPass).

### Staff — Step 1: Select session or door (Context)
- `header`
  - `Header` (`emphasis: normal`, `detail: brief`) — venue or event name with active door/mode (Eventbrite Organizer, Mindbody).
- `summary`
  - `Stats` (`figures: exact`, `arrange: strip`) — checked-in count, remaining expected, and waitlist/walk-ins (Eventbrite Organizer, Mindbody).
  - `Progress` (`figures: exact`, `tone: good`) — arrival fill bar against total capacity (Eventbrite Organizer, Mindbody).
- `collection`
  - `SlotAgenda` (`detail: full`, `group: dates`) — list of today's classes or timed entry sessions to open for check-in (Mindbody, Eventbrite timed events).
  - `List` (`arrange: rows`, `trail: chevron`) — list of active events or entrances (Eventbrite Organizer).

### Staff — Step 2: Scan or look up arrival (Verify)
- `header`
  - `Header` (`emphasis: quiet`, `detail: brief`) — active session/event title and live arrival count (Eventbrite Organizer, Mindbody).
- `context`
  - `Segmented` (`emphasis: normal`) — switch between "Check in", "Check out", and "Validate" modes or "Scan" vs. "List" tabs (Eventbrite Organizer).
  - `Banner` (`tone: warn`, `emphasis: quiet`) — offline mode / pending sync indicator when connectivity drops (Eventbrite Organizer).
- `highlight`
  - `Door` (`detail: full`) — integrated camera QR viewfinder, live arrival counter, recent scans, instant pass/error feedback, and manual search with per-guest check-in buttons (Eventbrite Organizer).
- `collection`
  - `ClassRoster` (`detail: full`) — live class attendance roster with capacity, waitlist count, and per-attendee `booked` / `checked_in` status (Mindbody, ClassPass studio desk).
  - `GuestList` (`detail: full`, `trail: badge`) — event guest list with party size, dietary/tier notes, and arrival status (Eventbrite Organizer).
- `actions`
  - `Actions` (`emphasis: normal`) — "Add walk-in" or "Undo last check-in" (Eventbrite Organizer, Mindbody).

### Kiosk — Step 1 & 2: Self-service lookup and confirm (Kiosk)
- `header`
  - `Header` (`emphasis: hero`, `detail: brief`) — studio/clinic welcome prompt and current session name (Mindbody Check-In).
- `context`
  - `Search` (`emphasis: hero`) — large name, phone, or member-ID lookup field (Mindbody Check-In).
- `highlight`
  - `Door` (`detail: brief`) — barcode/key-tag scan prompt paired with matching name results (Mindbody Check-In).
  - `Success` (`emphasis: hero`, `tone: good`) — brief auto-resetting confirmation after tapping check-in (Mindbody Check-In).
- `collection`
  - `ClassRoster` (`detail: brief`) — tap-your-name list for the current class window (Mindbody Check-In).
- `facts`
  - `SessionPack` (`detail: brief`) — remaining credits shown on confirmation (Mindbody Check-In).

## Motion

- **Pass reveal & ticket unfold**: Opening a digital boarding pass or event ticket uses a tactile card expansion or unrolling-ticket unfold with crisp spring damping (observed across ticket/boarding-pass micro-interactions on `60fps.design`), giving the guest immediate visual focus on the scannable code while keeping brightness-boost toggles instantaneous.
- **Scan / check-in confirmation**: High-throughput doors need an unmistakable, sub-300ms visual confirmation that resets cleanly for the next scan. Fits `check_burst` (on valid scan or tap-to-check-in) and `count_up` (incrementing the live arrival counter).
- **Swipe-to-check-in on roster**: Swiping a guest row right to admit them (Eventbrite Organizer) gives tactile confirmation as the row settles into the checked-in state; switching from camera scan to manual search uses a smooth spring-damped sheet transition. Fits `card_swipe`.
- **Live roster / recent arrival update**: Newly checked-in names appear at the top of the recent-arrivals log or update the roster seamlessly. Fits `record_arrive`.
- **Check-in window countdown**: Waiting for a timed check-in window to open uses a calm progress/timer cue. Fits `timer_spin` or `ring_fill` (for overall arrival capacity progress).
- **Refusal (duplicate / invalid / late)**: Immediate, crisp color and icon shift with a clear reason banner; avoid bouncy or playful animations when denying entry. Fits `none`.

## Copy patterns

- **Titles**: "Check in", "Your pass", "Door check-in", "Class roster", "Tap your name to sign in", "You're checked in".
- **Primary action labels**: "Check in", "Show pass", "Add to Apple Wallet", "Scan ticket", "Check in manually", "Add walk-in", "See front desk".
- **Empty lines**: "No arrivals yet — ready to scan.", "No guest found for that name or order number.", "No check-ins open right now. Your next window opens 15 minutes before start."
- **Waiting lines**: "Check-in opens in 12 minutes.", "Offline mode — check-ins are saved on this device and will sync automatically.", "Verifying ticket…"

## Edge cases

- **Duplicate scan / re-entry**: A QR code is scanned twice at the same or another entrance (Eventbrite Organizer) — show the exact timestamp of the first check-in so staff can distinguish an accidental double-tap from ticket sharing, and support explicit check-out mode when re-entry is allowed.
- **Dead phone or dim screen**: Guest cannot display or scan their QR code (Eventbrite, United, ClassPass) — staff must be able to switch in one tap from camera scan to searching by name, email, or confirmation number, and guest passes should offer a brightness boost (`PassCard` `bright`).
- **Offline venue / weak signal**: Underground studios or crowded halls lose connectivity (Eventbrite Organizer) — cache the expected roster locally, allow uninterrupted scanning/manual check-in, clearly indicate offline status, and reconcile conflicts once back online.
- **Wrong session or time slot**: Guest arrives for the 10:00 class while staff has the 09:00 roster open (Eventbrite recurring events, Mindbody) — flag the mismatch clearly and name the actual session the guest is booked for instead of showing a generic "Not found" error.
- **Document or payment block**: International flight requires passport check ("See agent" in United Airlines) or studio member has zero remaining pack credits (Mindbody) — block silent self-check-in and route the guest to the desk with the exact reason.
- **Late-arrival cutoff**: Guest arrives after the studio's lock-door cutoff (ClassPass) — disable self-check-in cleanly, state the cutoff policy, and avoid charging a double penalty if staff manually admits them as a courtesy.
