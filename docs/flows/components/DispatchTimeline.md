# DispatchTimeline

## What it is

A multi-resource horizontal day dispatch board showing rows of field workers or drivers (with check-in/online status, skills, and capacity) across hourly time columns, status-colored assigned job/stop blocks, and an unassigned queue tray so a dispatcher can assign or reassign work with time and skill visibility.

## Where it is seen

| App | Platform | Source URL | Usage |
| --- | --- | --- | --- |
| ServiceTitan | Web | https://www.servicetitan.com/features/dispatch-software | Real-time Dispatch Board with technician timeline rows, check-in status, skill tags, colored job status blocks, and an unassigned jobs tray. |
| Onfleet | Web | https://onfleet.com/features | Fleet dispatch view pairing driver rows (online/capacity status) with assigned stop timelines and unassigned tasks. |
| Spoke Dispatch | Web | https://spoke.com/dispatch | Multi-driver route timeline comparing stops per driver across the day with unassigned stop assignment. |
| MaintainX / UpKeep | Web | https://www.getmaintainx.com/features/work-order-software/ | Resource scheduling view showing technician workloads and time-windowed work orders across a day. |

## Why nearest existing components and shared axes do not work

* **`Roster` (`team` pack):** Built for weekly shift coverage (which staff works which day/shift), not hourly intraday job/stop blocks with unassigned work trays and skill-tag matching.
* **`SlotAgenda` (`booking` pack):** Single-column agenda of customer booking slots for one schedule; cannot compare multiple concurrent technicians/drivers side by side across hourly lanes.
* **`Timeline` (Core):** Single-actor vertical event history; cannot render a 2D `resources × hours` grid with overlapping conflict detection.
* **`Calendar` (Core):** Month/week date picker without multi-resource intraday lanes.
* **Shared variant axes:** No shared axis turns `Roster`, `Timeline`, or `SlotAgenda` into a multi-resource intraday dispatch grid with an unassigned tray.

## Data contract

* **Required fields:**
  * `date`: settled ISO date for the dispatch day (`string`)
  * `resources`: 1–12 dispatchable workers/drivers (`Array<{ id: string; name: string; status: "online" | "busy" | "offline"; skills?: string[]; capacity?: { used: number; max: number } }>`)
  * `blocks`: assigned time-windowed jobs/stops (`Array<{ id: string; resourceId: string; start: string; end: string; reference: string; title: string; status: "scheduled" | "dispatched" | "in_progress" | "completed" | "blocked"; priority?: "low" | "normal" | "high" | "urgent" }>`)
  * `unassigned`: pending jobs/stops awaiting assignment (`Array<{ id: string; reference: string; title: string; priority?: "low" | "normal" | "high" | "urgent"; window?: string; requiredSkills?: string[] }>`)
* **Settled data requirement:** `date`, `resources`, `blocks`, and `unassigned` must come from settled operational state; never fabricate worker check-in status or overlap-free slots.
* **When it must NOT be offered:**
  * For single-owner task lists or self-assigned queues (use `WorkQueueRow` or `RequestQueue`).
  * When jobs have no scheduled time windows or there is only one worker (use `SlotAgenda` or `List`).

## Placement and pick line

* **Placement:** `requests` pack (`packages/ui/src/packs/requests/components/DispatchTimeline.tsx`).
* **Pick:** Dispatch and balance intraday jobs or delivery stops across multiple workers or drivers on an hourly timeline alongside an unassigned queue. Not weekly shift scheduling (`Roster`), a single-column booking agenda (`SlotAgenda`), or a vertical history log (`Timeline`).

## Slots

* `collection` (Dispatcher assignment board in `assign_work_order` and `delivery_tracking`)

## Research records that use it

* [assign_work_order.md](../research/assign_work_order.md)
* [delivery_tracking.md](../research/delivery_tracking.md)

## States, motion and accessibility

* **States:**
  * `filled`: resource rows with status indicator and assigned blocks across the day, plus collapsible unassigned tray; highlights time overlaps or missing-skill warnings in `warn`/`bad` tone.
  * `empty`: all jobs assigned (`Unassigned queue clear`) or no jobs scheduled for the selected date.
  * `waiting`: keeps resource rows and existing blocks anchored while an assignment commits; shows pending indicator on the target block only.
  * `error` / `refusal`: preserves prior assignment if the worker goes offline or a conflict occurs, displaying an inline reason.
* **Motion:** Pair with `record_arrive` when an unassigned job commits onto a resource lane after host acknowledgement; instant cut under reduced motion with no animated sweep across untouched rows.
* **Accessibility:** Every job assignment has a keyboard/tap alternative (select unassigned item → choose resource and time slot via accessible picker) so drag-and-drop is never required; at 390 px phone width, switches cleanly to a per-resource stacked/tabbed lane view with horizontally scrollable hours and non-clipped labels.
