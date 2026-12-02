# Assign Work Order (assign_work_order)

Job: Triage an incoming maintenance, repair, or service request into a scoped work order, assign it to a qualified and available technician/owner, and track its hand-off through on-site execution, parts/time logging, and sign-off. Roles: Requester (submits the issue and checks status), Dispatcher / Manager (triages priority, matches skills/availability, assigns or reassigns the work order, monitors completion), Technician / Assignee (receives dispatch, transitions status, completes required procedure checks, logs labor/parts, captures sign-off).

## References

| App | Platform | Source URL | What we looked at |
| --- | --- | --- | --- |
| MaintainX | Web, iOS, Android | https://www.getmaintainx.com/features/work-order-software/ | Work order creation & QR asset intake, priority and team/technician assignment, mandatory digital procedures/checklists with photo/meter capture, parts deduction, wrench-time timer, mobile digital sign-off. |
| ServiceTitan | Web (Dispatch Board), iOS/Android (Field Mobile) | https://www.servicetitan.com/features/dispatch-software | Real-time Dispatch Board (technician timeline rows, unassigned jobs tray, skill tag validation, check-in availability, GPS map), Schedule Assistant ranking, live job status transitions (Scheduled -> Dispatched -> Working -> Done). |
| UpKeep | Web, iOS, Android | https://www.upkeep.com/product/work-order-management | Unlimited requester intake portal with photo/QR scan, supervisor triage & priority escalation, skill/location/workload-based routing, mobile status tracking (Open, In Progress, Waiting on Parts, Completed), audit trail. |
| Linear | Web, macOS, Windows, iOS, Android | https://linear.app/docs/triage | Dedicated Triage inbox separating unvetted incoming reports from active queues, priority/duplicate/decline triage actions, single-owner assignment with workload visibility and cycle rollover. |
| MaintainX & UpKeep (App Store) | iOS | https://apps.apple.com/us/app/maintainx-cmms-eam/id1454524107 / https://apps.apple.com/us/app/upkeep-work-order-maintenance/id987747863 | Shipped mobile work-order queues, QR asset scan intake, mandatory procedure checklists, wrench-time timers, and signature closeout. |
| ServiceTitan Field & Linear Mobile (App Store) | iOS | https://apps.apple.com/us/app/servicetitan-field/id1615694204 / https://apps.apple.com/us/app/linear-mobile/id6446816069 | Shipped field-technician dispatch views, mobile status transitions, and fast triage inbox / single-owner assignment. |
| Refero & Mobbin | Web / iOS | https://refero.design/ / https://mobbin.com/apps | High-density operations & Linear triage layouts (compressed rows, muted status accents, slide-in right inspector drawers). |
| 60fps.design & Layers | Web / iOS | https://60fps.design / https://layers.to | High-framerate task-board drag-and-drop physics, keyboard-triage column shifts, and inspector-drawer transitions. |

## Common flow

### Role: Requester (optional intake & status)

1. **Submit request / status check screen**
   - Top to bottom: header with "Report an issue" title; intake fields for asset/location (with optional QR/barcode scan), issue description, urgency, and photo attachment; once submitted, a hand-off receipt showing ticket reference, triage status, assigned technician (when dispatched), and latest status updates.
   - Primary action: Submit request.
   - What happens next: The request lands in the dispatcher's Triage / Unassigned queue with a tracking reference shared across both roles.

### Role: Dispatcher / Manager

1. **Triage & unassigned queue screen**
   - Top to bottom: header with queue title and "New work order" button; summary counts (unassigned, emergency/high priority, overdue, waiting on parts); filter bar by priority, location/zone, asset, or status; queue of incoming requests and unassigned work orders showing reference ID, title, asset/location, reported urgency, SLA/due time, and triage action.
   - Primary action: Open request to triage & assign (or drag/assign directly from the queue).
   - What happens next: Opening a request shows the triage & assignment view (or opens the Dispatch Board with the unassigned tray focused).

2. **Triage & assign technician screen**
   - Top to bottom: header with work order reference and status badge; incoming report summary (requester note, asset/equipment ID, attached photos, location); triage controls to set effective priority (Low, Medium, High, Emergency), link duplicates, attach a standard procedure/checklist template, and set a target time window; technician assignment picker or dispatch timeline showing candidates filtered/ranked by required skill tags, checked-in availability, current workload, and proximity/zone; primary "Assign & dispatch" action.
   - Primary action: Assign & dispatch work order.
   - What happens next: The work order status changes to Scheduled or Dispatched, a push notification and hand-off record are sent to the technician, and the job block appears on the technician's timeline/queue.

3. **Dispatch oversight & exception screen**
   - Top to bottom: header with date/shift selector and live status filters; fleet/team dispatch view (technician rows across the day or grouped work-order list) color-coded by live state (Scheduled, Dispatched, Working, Blocked/Waiting on Parts, Done); exception banner for blocked, overdue, or unacknowledged dispatches; quick Reassign or Escalate actions.
   - Primary action: Reassign blocked/delayed work order or review completed sign-off.
   - What happens next: Reassigning transfers ownership cleanly, notifies both technicians, and logs the reassignment in the audit trail.

### Role: Technician / Assignee

1. **Assigned work queue screen**
   - Top to bottom: header with technician name, check-in/available toggle, and shift summary; highlighted urgent or active ("In Progress") work order card; grouped list of assigned work orders sorted by priority and scheduled window (Emergency/High pinned at top, followed by Today, Upcoming, and Waiting on Parts).
   - Primary action: Open next work order (or tap "Start / Arrive" on the active job).
   - What happens next: Opening the work order displays full asset context, instructions, and execution controls.

2. **Work order execution & sign-off screen**
   - Top to bottom: header with work order reference, priority pill, and status selector (Dispatched -> Working -> Waiting on Parts -> Done); hand-off & asset facts (asset ID, location/address, requester note, history); active labor timer (start/pause/log minutes); required procedure checklist (safety/Lockout-Tagout checks, repair steps, mandatory photo or meter-reading steps); parts & materials consumed section; blocked/on-hold escalation option (e.g., "Waiting on Parts" with reason note); final sign-off block (equipment operational status + digital signature when required).
   - Primary action: Transition status ("Start work" -> "Complete & sign off", or "Put on hold / Waiting on parts").
   - What happens next: Completing locks the execution record, deducts consumed parts, records total labor time and timestamped signature in the asset audit trail, and notifies the dispatcher and requester.

## States

- **Empty**
  - Dispatcher: Empty triage queue celebrates "All caught up — no unassigned requests" with a secondary button to create a manual or preventive work order.
  - Technician: No assigned work orders for the shift shows "No jobs assigned right now" plus check-in status confirmation so the tech knows they are visible to dispatch.
- **Waiting**
  - Dispatcher: Dispatched work order not yet acknowledged or started by the technician shows a "Waiting for technician" hand-off state (and escalates if unacknowledged past SLA).
  - Technician: A work order put on hold for parts shows a distinct "Waiting on Parts" badge with the blocker note and remains accessible in a separate tab/section without cluttering active work.
  - Requester: Submitted request awaiting triage shows "Received — waiting for review" with the reference number.
- **Error**
  - Dispatcher: Submitting an assignment without required fields (missing assignee or invalid time window where end precedes start) highlights the field inline; failed push/sync shows a retry banner.
  - Technician: Attempting to log negative/invalid parts quantities or upload a failed photo while offline queues changes locally with a clear "Offline — queued to sync" banner rather than losing checklist progress.
- **Refusal**
  - Dispatcher: Assigning a specialized job (e.g., commercial chiller or high-voltage electrical) to a technician who lacks the required skill tag or is checked out triggers a skill/availability mismatch refusal or explicit supervisor override prompt (ServiceTitan).
  - Technician: Attempting to mark a work order "Done" when mandatory procedure steps, required photos, or final sign-off signature are incomplete is refused—the Complete button stays disabled and scrolls/highlights the missing required item (MaintainX, ServiceTitan).
- **Success**
  - Dispatcher: Assignment immediately updates the dispatch board color/slot and displays a confirmed hand-off receipt with the technician's name and reference ID.
  - Technician: Sign-off confirms closure ("Work order #WO-412 completed — 1h 20m logged, 2 parts recorded"), updates asset status, and returns to the queue with the next job ready.

## Where apps differ and why

- **Assignment surface — SLOT (highlight + collection)**
  - A: Horizontal multi-technician Dispatch Board with time slots, unassigned job tray, skill indicators, and live truck GPS map (ServiceTitan), fits field-service fleets with tight appointment windows and travel zones.
  - B: Queue + assignee picker list with workload counts and skill/team filters (MaintainX, UpKeep, Linear), fits facility maintenance and engineering teams where work is prioritized by urgency/asset rather than strict appointment slots.
- **Intake triage boundary — OPTION**
  - A: Dedicated Triage inbox where incoming requests are vetted, prioritized, deduplicated, or declined before becoming active work orders (Linear, UpKeep request portal), fits environments with high-volume external or operator reports.
  - B: Direct work-order creation with immediate assignment or QR-triggered PM auto-assignment (MaintainX), fits small teams or standardized preventive maintenance where gating adds friction.
- **Execution strictness — OPTION**
  - A: Structured worksheet enforcing mandatory procedure checks, photo/meter capture, parts consumption, wrench-time timer, and digital signature before closing (MaintainX, ServiceTitan, UpKeep), fits regulated facilities, manufacturing, and billed field service.
  - B: Lightweight status transitions + freeform comments (Linear), fits knowledge/software work where physical parts, safety lockouts, and on-site signatures do not apply.
- **Blocked / Waiting-on-Parts handling — OPTION**
  - A: Dedicated "Waiting on Parts / On Hold" status with structured blocker reason that pauses SLA/timer and surfaces on the dispatcher's exception view (UpKeep, MaintainX), fits repair operations dependent on physical inventory.
  - B: Reassigning or rolling incomplete work into the next time-boxed cycle (Linear), fits sprint-based teams without physical parts blockers.
- **Availability gating — OPTION**
  - A: Explicit technician check-in / check-out tied to timesheets that hides off-duty techs from dispatch (ServiceTitan), fits shift-based field fleets.
  - B: Always-assignable team directory with open-task count or workload indicator (MaintainX, UpKeep, Linear), fits salaried or multi-day maintenance teams.

## Slot alternatives (mapped to our catalog)

### Screen 1: Triage & unassigned queue screen (Dispatcher / Manager)

- **header**
  - `Header` (`detail: full`, `trail: badge`) — "Triage & Dispatch" title, unassigned count badge, and "New work order" button (UpKeep, Linear, MaintainX).
- **summary**
  - `Stats` (`arrange: strip`, `figures: exact`, `labels: key`) — Unassigned, Emergency/High, In Progress, and Waiting on Parts counts (UpKeep, MaintainX).
  - `Banner` (`tone: bad`, `lead: icon`, `trail: chevron`) — escalates emergency or SLA-breaching requests pinned above the queue (UpKeep, ServiceTitan).
- **collection**
  - `RequestQueue` (`detail: full`) — SLA-aware incoming service queue for triaging reports before conversion to work orders; use when SLA timers and triage separation matter (UpKeep, Linear).
  - `WorkQueueRow` (`group: sections`, `trail: badge`, `detail: full`) — unassigned work orders showing reference, priority, asset/location, due time, and Review/Assign action; in high-density operations boards (Linear on Refero & Mobbin), use compressed rows (`detail: brief`) with muted semantic accents (`tone: neutral` / `tone: warn` / `tone: bad`) reserved strictly for priority/selection, opening a non-blocking right-side inspector `Sheet` (`detail: full`) rather than a full page reload (MaintainX, Linear).
  - `MISSING:DispatchTimeline` — multi-technician horizontal day timeline (rows = technicians with check-in status & skill tags, columns = hours of day, time-windowed job blocks colored by live status, plus unassigned job tray). Bindable data contract: `{ date: string, resources: [{ id, name, skills?: string[], checkedIn: boolean, capacity? }], blocks: [{ id, resourceId, start, end, reference, title, status, priority }], unassigned: [{ id, reference, title, priority, requiredSkills?: string[], window? }] }`. Appears in ServiceTitan Dispatch Board and MaintainX/UpKeep resource scheduling views (and Onfleet/Spoke Dispatch in `delivery_tracking`); cannot be expressed with `Roster` (weekly shift cover only) or `Calendar` (single-actor date grid).
- **actions**
  - `FilterBar` (`arrange: strip`, `overflow: peek`) — filter by priority (Emergency/High/Medium/Low), location, skill tag, or status (UpKeep, ServiceTitan, MaintainX).

### Screen 2: Triage & assign technician screen (Dispatcher / Manager)

- **header**
  - `Header` (`detail: full`, `trail: badge`) — work order/request reference, title, and current status pill (MaintainX, UpKeep, Linear).
- **highlight**
  - `RequestTriage` (`detail: full`) — compare reported urgency vs. impact, set effective priority, route to team/assignee, or link as duplicate; use for formal intake triage (UpKeep, Linear).
- **facts**
  - `KeyValue` (`arrange: rows`, `detail: full`, `labels: key`) — asset ID, location, requester, SLA/due window, and required skill tags (MaintainX, ServiceTitan, UpKeep).
  - `Gallery` (`aspect: square`, `overflow: peek`) — requester-submitted photos of the broken equipment or site (UpKeep, MaintainX).
- **collection**
  - `People` (`arrange: rows`, `lead: avatar`, `trail: badge`, `detail: full`) — ranked technician picker showing avatar, skill match badges, availability/check-in state, and current open job count; use for fast mobile/web assignment (MaintainX, UpKeep, Linear).
  - `MapPins` (`aspect: wide`, `detail: brief`) — nearby checked-in technicians plotted relative to the job site for emergency dispatch; use for field-service fleets (ServiceTitan).
- **context**
  - `HandoffReceipt` (`detail: full`) — confirms dispatch hand-off from dispatcher to technician with shared reference and acknowledgement state (`waiting` -> `received`) (ServiceTitan, MaintainX).
- **actions**
  - `Actions` (`arrange: strip`, `emphasis: hero`) — "Assign & dispatch" (primary) and "Link duplicate / Decline" (secondary) (UpKeep, Linear, ServiceTitan).

### Screen 3: Assigned work queue screen (Technician / Assignee)

- **header**
  - `Header` (`detail: full`, `trail: toggle`) — technician view title with shift Check-In / Available toggle (ServiceTitan, MaintainX).
- **highlight**
  - `Card` (`emphasis: hero`, `detail: full`, `trail: badge`) — spotlights the currently active ("Working") or highest-priority Emergency work order with one-tap "Resume" / "Arrive" (ServiceTitan, UpKeep).
- **collection**
  - `WorkQueueRow` (`group: sections`, `trail: badge`, `detail: full`) — assigned work orders grouped by Active / Today / Waiting on Parts, showing reference, priority, asset, and due window (MaintainX, UpKeep).
  - `List` (`group: dates`, `lead: icon`, `trail: chevron`, `detail: full`) — chronological list of scheduled appointments for field technicians (ServiceTitan).

### Screen 4: Work order execution & sign-off screen (Technician / Assignee)

- **header**
  - `Header` (`detail: full`, `trail: badge`) — work order reference (`#WO-412`), priority, and live status badge (MaintainX, ServiceTitan, UpKeep).
- **highlight**
  - `WorkOrder` (`detail: full`) — core assigned execution worksheet combining required procedure checks, logged wrench time, consumed parts/unit costs, asset ref, blocked reason ("Waiting on Parts"), and sign-off state; use as the primary execution surface across field and facility maintenance (MaintainX, ServiceTitan, UpKeep).
- **facts**
  - `Address` (`detail: full`) — customer/site address with map tile, directions, access note, and call button; use for off-site field service visits (ServiceTitan).
  - `Timer` (`emphasis: normal`, `detail: brief`) — live start/pause wrench-time counter when active labor timing is emphasized above the worksheet (MaintainX).
- **collection**
  - `Checklist` (`lead: check`, `trail: badge`, `detail: full`) — standalone safety/procedure steps when execution is checklist-only without parts/cost tracking (MaintainX, UpKeep).
  - `Camera` (`aspect: wide`, `detail: full`) — capture mandatory before/after repair photos or scan asset/part QR barcodes (MaintainX, UpKeep, ServiceTitan).
  - `Signature` (`paperwork` pack; `detail: full`) — interactive finger/stylus signature capture pad with dated stamp for technician or customer closeout sign-off (MaintainX, ServiceTitan, UpKeep).
- **actions**
  - `Actions` (`arrange: rows`, `emphasis: hero`) — "Start work" / "Complete & sign off" (primary, gated on required checks and signature) and "Put on hold / Waiting on parts" (secondary, opens blocker-reason `Sheet`) (MaintainX, ServiceTitan, UpKeep).

## Motion

- **Hand-off (dispatching a work order to a technician or transferring a reassigned job — 60fps.design, Layers, Linear):** Keyboard-driven triage and status shifts use tension-heavy, low-bounce spring physics so rows move between stages instantaneously without floaty lag; opening a work order slides in a right-hand inspector drawer (~200–250ms ease-out) without leaving the queue or dispatch board. Dragging a job block onto a technician's timeline lifts the card with subtle scale/tilt ghost physics while dashed drop targets highlight valid slots. Newly dispatched work orders land at the top of the technician's queue with a subtle arrival transition, and the dispatcher's hand-off receipt updates when the technician acknowledges or arrives. Existing signature: `record_arrive`.
- **Confirm (checking off procedure steps, starting/stopping wrench timer, completing sign-off):** Checking off a mandatory procedure step gives crisp completion feedback; an active labor timer shows continuous running motion while wrench time accrues. Existing signatures: `check_burst` (procedure step check-off and final work-order completion) and `timer_spin` (active wrench-time labor timer).
- **Refusal (skill mismatch on dispatch or incomplete mandatory checks/signature on close):** Disabled primary button with clear inline validation callout and smooth scroll to the first unmet requirement; skill mismatch opens a warning confirmation sheet rather than silently failing. Existing signature: `none`.

## Copy patterns

- **Titles:** "Triage queue", "Dispatch board", "Work order #WO-412", "Assign technician", "Required checks", "Sign off & close".
- **Primary action labels:** "Triage & assign", "Assign & dispatch", "Check in", "Start work", "Arrive on site", "Log part used", "Put on hold", "Complete & sign off".
- **Empty lines:** "All caught up — no unassigned work requests." / "No work orders assigned to you yet. Stay checked in to receive dispatches."
- **Waiting / blocked lines:** "Dispatched to Alex M. — waiting for acknowledgement." / "Waiting on parts: 2-inch check valve (ETA Thu)." / "Saved offline — time and photos will sync when back online."

## Catalog synthesis (U24)

The source observations above remain the research input. The executable blueprint uses the current catalog contract rather than treating illustrative variant names as supported API:

- `WorkQueueRow` supports `detail: full/brief`, not grouping or trail axes. `List` with `group: sections`, `arrange: rows`, and time-labelled metadata is the mobile fallback for the [ServiceTitan dispatch board](https://www.servicetitan.com/features/dispatch-software). It does not simulate resource lanes, drag scheduling, GPS or conflict checking. `DispatchTimeline` remains the proposal.
- `Choice` with full detail supplies the single-owner picker observed in [MaintainX](https://www.getmaintainx.com/features/work-order-software/) and [UpKeep](https://www.upkeep.com/product/work-order-management); eligibility and workload are row facts. Core `KeyValue`, `Field` and `Checklist` compose the worksheet while pack-only `WorkOrder`, `RequestTriage`, `RequestQueue` and `Signature` are outside the bounded core flow registry.
- `Checklist` (`collection`, `detail: full`) and `Timer` (`facts`, `figures: exact`, stopwatch props) carry `check_burst` and `timer_spin`. `HandoffReceipt` uses `summary` or `facts`, never `context`. Only a settled acknowledgement/receipt carries `record_arrive`; merely sending dispatch or awaiting triage does not.
- Direct creation plus lightweight status changes is the baseline. Intake triage, structured execution, parts hold, cycle rollover and shift check-in are explicit optional step sets. Parts holds and cycle rollover are alternatives, not interchangeable labels.
- Gallery forms demonstrate synthetic records, not a production procedure engine, inventory deduction, offline sync, signature capture or push service. Sign-off entry references existing evidence; it must not be presented as a captured signature. All five required state screens retain the same reference.

## Edge cases

- **Reassignment mid-execution:** If a technician is pulled onto an emergency job after already logging 25 minutes and 1 part on `#WO-412`, reassigning must preserve the first technician's partial labor/parts entries and checklist progress for the incoming technician rather than resetting the worksheet.
- **Multiple technicians on one work order (crew / helper):** Large repairs often require a lead technician plus a helper; labor timers and sign-offs must support per-technician time entries while keeping one clear primary owner for accountability.
- **Offline plant floors & mechanical rooms:** Technicians routinely lose connectivity inside basements, rooftops, and factory floors; the full procedure checklist, asset history, timer, photo capture, and signature pad must work offline and merge cleanly on reconnect without overwriting concurrent dispatcher notes.
- **Inventory stockout during parts logging:** If a technician logs a part whose tracked stock is zero (or mismatched), allow recording the actual part used with a stock-discrepancy flag for the inventory manager rather than blocking the technician from closing a completed repair.
- **Duplicate emergency reports on the same asset:** Multiple operators often scan the same broken machine QR code within minutes; triage must make linking duplicates effortless so all reporters receive status updates from the single dispatched work order without dispatching two technicians.
- **Emergency preemption:** When an Emergency work order is dispatched to a technician who is currently "Working" on a Medium-priority job, prompt to pause the current job's timer cleanly ("Pause #WO-410 and switch to Emergency #WO-419?") so wrench time is never double-counted.
