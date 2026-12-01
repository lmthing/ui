# Delivery Tracking & Fulfillment (delivery_tracking)

Job: Coordinate live last-mile fulfillment across dispatcher, driver/courier, and recipient—from multi-stop route dispatch and turn-by-turn stop execution to verified Proof of Delivery (POD) or failed-attempt recovery. Roles: Dispatcher (plans routes, assigns stops, monitors fleet progress and exceptions), Driver / Courier (executes ordered stops, contacts recipients, captures POD or logs failed attempts), Recipient (tracks live arrival window, sets drop-off instructions or redirects, provides hand-off verification, views POD receipt).

## References

| App | Platform | Source URL | What we looked at |
| --- | --- | --- | --- |
| Onfleet | Web (Dispatch), iOS/Android (Driver), Mobile Web (Recipient) | https://onfleet.com/features | Live fleet map + task queue, mandatory POD gates (geotagged photo, digital signature, barcode scan, ID/age verification), offline driver assist, automated SMS recipient tracking links. |
| Spoke Dispatch & Spoke Route Planner (formerly Circuit) | Web (Dispatch), iOS/Android (Driver), Web (Recipient) | https://spoke.com/dispatch | Multi-stop route optimization, per-stop POD configuration, 3-stage recipient notifications (route started, stop is next, delivered/failed), failed-stop reason logging and next-day rollover. |
| FedEx Delivery Manager | Web, iOS, Android | https://www.fedex.com/en-us/delivery-manager.html | Delivery-day live map tracking within a 4-hour window, Picture Proof of Delivery (PPOD), in-advance electronic signature release (with restrictions for direct/adult signatures), redirect to retail hold locations. |
| DoorDash Dasher | iOS, Android | https://help.doordash.com/dashers/s/ | Drop-off verification branches ("Leave at door" mandatory photo vs. "Hand it to me" 4-digit PIN entry), "Cannot Collect PIN" escalation flow with customer contact and backup photo. |
| Onfleet Driver & Spoke Route Planner (App Store) | iOS | https://apps.apple.com/us/app/onfleet-driver/id888636737 / https://apps.apple.com/us/app/circuit-route-planner/id1527473715 | Shipped driver route maps, ordered stop cards, barcode/photo/signature POD capture, and offline delivery logging. |
| FedEx Mobile & DoorDash Dasher (App Store) | iOS | https://apps.apple.com/us/app/fedex-mobile/id433364969 / https://apps.apple.com/us/app/doordash-dasher/id1162446736 | Shipped recipient tracking maps, Picture Proof of Delivery receipts, and courier drop-off verification screens. |
| Shop (App Store) | iOS | https://apps.apple.com/us/app/shop-track-pay-discover/id1223471316 | Unified consumer live package map, milestone stepper, and delivered receipt cards across carriers. |
| Mobbin, Refero & 60fps.design | iOS / Web | https://mobbin.com/apps / https://refero.design/ / https://60fps.design | Real-world live tracking map sheets, order-status timelines, POD photo galleries, and geolocation/route-draw micro-interactions. |

## Common flow

### Role: Dispatcher

1. **Fleet & route dispatch screen**
   - Top to bottom: header with date, active fleet count, and route publish/optimize action; summary KPIs (total stops, completed, in-transit, failed/at-risk); split map and route/stop list showing live driver positions, assigned route polylines, and unassigned stops; filter controls for driver, status, and exceptions.
   - Primary action: Assign/optimize route and dispatch to driver (or reassign a failed/delayed stop).
   - What happens next: Dispatched stops push immediately to the driver's mobile queue, and the first recipient notification ("Out for delivery with estimated window") fires when the driver starts the route.

2. **Stop exception & audit detail screen**
   - Top to bottom: header with stop reference, tracking ID, and live status badge; hand-off status card showing driver assignment and acknowledgement; structured delivery facts (address, time window, required POD rules, recipient contact, special instructions); captured POD evidence (geotagged drop-off photo, signature, barcode scan, or failed-attempt reason and timestamp); actions to contact driver/recipient, re-attempt, or roll over to next day's route.
   - Primary action: Reassign / schedule re-attempt (for failed stops) or resolve exception.
   - What happens next: Reassigning moves the stop onto another driver's active route or next-day queue and updates the recipient's live tracking link.

### Role: Driver / Courier

1. **Active multi-stop route screen**
   - Top to bottom: header with route progress ("Stop 4 of 18") and online/offline sync indicator; map preview of remaining stops in travel order; highlighted "Next stop" card with address, recipient name, delivery window, package count/barcode hint, and quick Launch Navigation + Call/Message buttons; ordered list of upcoming and completed stops below.
   - Primary action: Start route / Navigate to next stop (then tap "Arrived at stop").
   - What happens next: Starting the route notifies recipients; tapping "Arrived" shifts the stop status to arriving/at-door and opens the stop delivery & POD capture screen.

2. **Stop delivery & Proof of Delivery (POD) screen**
   - Top to bottom: header with stop number, recipient name, and package count; address & access instructions block (gate code, "Leave at front porch", "Signature required"); required POD checklist/gates enforced by dispatch (e.g., scan package barcode, capture drop-off photo, collect recipient signature, enter 4-digit hand-off PIN, or scan ID); optional driver note field; primary "Complete delivery" button (locked until mandatory POD gates pass) and secondary "Cannot deliver / Mark failed" action.
   - Primary action: Capture required POD and confirm delivery (or log failed attempt with reason).
   - What happens next: Confirming uploads geotagged POD evidence (or queues it offline), triggers the recipient's delivered notification with the POD photo/receipt, and advances the driver directly to the next stop. Selecting "Cannot deliver" opens a failure-reason selector (not home, wrong address, business closed, inaccessible gate, refused PIN) and optionally requires a proof-of-attempt photo before moving on.

### Role: Recipient

1. **Live delivery & instructions screen**
   - Top to bottom: header with carrier/sender name and tracking number; live delivery tracker showing courier position on map, current step (Out for delivery / Driver is next / Arriving now), and estimated arrival window; delivery address & drop-off instructions card; action buttons to update drop-off note, pre-sign (when eligible), redirect to a nearby hold/pickup location, or contact driver via masked call/text; hand-off PIN card when PIN verification is required.
   - Primary action: Update delivery instructions / redirect hold location (or share 4-digit PIN at hand-off).
   - What happens next: Instruction updates sync immediately to the driver's stop card; if redirected to a hold point, the stop reroutes and generates a pickup QR/pass once ready.

2. **Proof of Delivery receipt screen**
   - Top to bottom: header with "Delivered" confirmation and exact timestamp; hand-off receipt showing reference, courier/carrier, and drop-off location label ("Front porch"); Picture Proof of Delivery photo (or signed-by name / pickup pass); quick issue-report or rating action.
   - Primary action: Confirm receipt or report a delivery problem.
   - What happens next: Reporting a missing or misdelivered package opens a structured exception ticket with the POD photo and GPS record already attached.

## States

- **Empty**
  - Dispatcher: No active routes or unassigned stops for the selected date shows an empty state with an "Import stops" or "Create route" CTA.
  - Driver: Before dispatch or after finishing the final stop, shows a clear end-of-route summary ("All 18 stops complete — 17 delivered, 1 returned to depot") with a hand-off/check-out action.
  - Recipient: Tracking link opened before the route starts shows the scheduled delivery date/window and a quiet status ("Waiting for driver to start route") rather than an empty map.
- **Waiting**
  - Dispatcher: Dispatched route awaiting driver start shows a "Waiting for driver" hand-off receipt badge; offline driver shows "Last GPS ping 12 min ago" without erasing their route.
  - Driver: Uploading POD photos in a cellular dead zone shows a local "Saved offline — will sync" banner and lets the driver proceed immediately to the next stop (Onfleet offline driver assist).
  - Recipient: Live ETA updates dynamically as upstream stops finish; when the driver is 1 stop away, the screen elevates to "Your stop is next" (Spoke Dispatch).
- **Error**
  - Dispatcher: Address geocoding failure flags the specific stop row with a pin-correction prompt before route optimization runs.
  - Driver: Barcode scan mismatch ("Scanned parcel #4821 does not match stop #4819") or blurry/dark photo warning blocks completion with an immediate rescan/retake option; invalid 4-digit PIN allows retry or switches to the "Cannot collect PIN" escalation path (DoorDash Dasher).
  - Recipient: Failed redirect request (e.g., package already on final leg) shows a clear explanation and keeps the current live ETA visible.
- **Refusal**
  - Dispatcher: Attempting to dispatch a route with missing required addresses or unassigned vehicle capacity is refused with inline blockers.
  - Driver: Trying to tap "Complete delivery" before fulfilling mandatory POD gates (photo, signature, barcode, or age/ID check) is refused—the primary button stays locked or highlights the missing gate (Onfleet, DoorDash Dasher).
  - Recipient: Attempting to electronically pre-sign or delegate pickup for an Adult Signature or Direct Physical Signature shipment is refused with the regulatory/sender restriction explained (FedEx Delivery Manager).
- **Success**
  - Dispatcher: Live KPIs increment, the stop pin turns completed on the fleet map, and the POD thumbnail/signature attaches to the audit log.
  - Driver: Brief confirmation state on stop completion that auto-advances to the next stop card so the driver stays hands-free as quickly as possible.
  - Recipient: Instant transition to the Delivered receipt showing the drop-off timestamp and Picture Proof of Delivery photo.

## Where apps differ and why

- **Driver view of the route — SLOT (highlight + collection)**
  - A: Map-first split view with linked stop list and route polyline (Spoke Route Planner / Circuit, Onfleet), fits dense multi-stop courier routes where drivers check geography and cluster order.
  - B: Single active-stop focus card with turn-by-turn launch and hidden/secondary queue (DoorDash Dasher), fits on-demand 1–2 stop gigs where minimizing distraction is critical.
- **Proof of Delivery (POD) enforcement — OPTION**
  - A: Dispatcher-configurable mandatory gates per stop (photo, signature, barcode, ID scan, notes) that block completion until satisfied (Onfleet, Spoke Dispatch), fits B2B, pharmacy, alcohol, and regulated fleets.
  - B: Delivery-type branched verification ("Leave at door" forces photo; "Hand it to me" requires 4-digit PIN only on flagged orders, otherwise one-tap confirm) (DoorDash Dasher), fits high-volume consumer food/grocery drop-offs.
- **Recipient delivery-day control — OPTION**
  - A: Active redirection & authorization controls (hold at retail location, virtual pre-sign, vacation hold, third-party pickup QR) (FedEx Delivery Manager), fits parcel carriers with multi-day transit and retail pickup networks.
  - B: Passive live tracking + masked driver contact + drop-off note only (Onfleet, Spoke Dispatch), fits same-day local couriers where routes are locked once dispatched.
- **Failed delivery recovery — OPTION**
  - A: Driver logs failure reason + proof photo and continues route; dispatcher rolls failed stops into next-day route optimization (Spoke Dispatch, Onfleet), fits scheduled multi-stop fleets.
  - B: Immediate in-app escalation timer ("Contact customer, wait, leave in safe place with backup photo") to avoid returning perishable goods (DoorDash Dasher), fits hot food and perishable deliveries.
- **Live map visibility for recipients — SLOT (highlight)**
  - A: Continuous live vehicle pin on map once out for delivery or within the delivery window (Onfleet, FedEx Delivery Manager), fits high-trust residential deliveries.
  - B: Milestone progress + ETA window until the driver is 1–2 stops away, then reveals live map (Spoke Dispatch), fits multi-stop routes where showing the driver far away earlier in the day causes confusion.

## Slot alternatives (mapped to our catalog)

### Screen 1: Fleet & route dispatch screen (Dispatcher)

- **header**
  - `Header` (`detail: full`, `trail: badge`) — date, active drivers count, and "Optimize & Dispatch" action (Onfleet, Spoke Dispatch).
- **summary**
  - `Stats` (`arrange: strip`, `figures: exact`, `labels: key`) — Delivered / In Transit / Remaining / Failed counts across the shift (Spoke Dispatch, Onfleet).
  - `Banner` (`tone: warn`, `lead: icon`, `trail: chevron`) — surfaces active delivery exceptions or offline drivers needing attention (Onfleet).
- **highlight**
  - `MapList` (`aspect: wide`, `detail: full`) — split live fleet map and linked stop/driver rows; use for multi-stop dispatch centers (Onfleet, Spoke Dispatch).
  - `Route` (`detail: full`, `trail: value`) — ordered stop path for inspecting a single selected driver's route with total distance (Spoke Dispatch).
- **collection**
  - `WorkQueueRow` (`group: sections`, `trail: badge`, `detail: full`) — unassigned or failed stops waiting for dispatcher action (re-route / re-attempt) with priority and window (Onfleet, Spoke Dispatch).
  - `MISSING:DispatchTimeline` — multi-driver horizontal day timeline (driver rows with capacity/online status × hourly time slots, colored stop/route blocks, and unassigned stop tray). Bindable data contract: `{ date: string, resources: [{ id, name, status, capacity }], blocks: [{ id, resourceId, start, end, label, status, stopCount? }], unassigned: [{ id, label, window, priority }] }`. Appears in fleet dispatch and field-service scheduling tools (Onfleet, Spoke Dispatch, and ServiceTitan in `assign_work_order`); cannot be expressed with `Roster` (weekly shift cover only) or `Timeline` (single-actor vertical list).
- **actions**
  - `FilterBar` (`arrange: strip`, `overflow: peek`) — filter by driver, stop status (Unassigned, Active, Completed, Failed), or POD exception (Onfleet, Spoke Dispatch).

### Screen 2: Active multi-stop route screen (Driver / Courier)

- **header**
  - `Header` (`detail: brief`, `trail: badge`) — route progress ("Stop 4 of 18") + online/offline sync badge (Onfleet, Spoke Route Planner).
- **highlight**
  - `Route` (`detail: full`, `trail: value`) — ordered stops along the active path with total remaining distance; use for multi-stop couriers (Spoke Route Planner, Onfleet).
  - `Address` (`detail: full`) — focused active-stop destination card with map tile, access note, one-tap directions, and masked call; use for single-stop execution focus (DoorDash Dasher, Onfleet).
- **collection**
  - `MapList` (`detail: brief`) — toggleable map + stop list for drivers who inspect nearby stops on the map (Spoke Route Planner).
  - `List` (`group: sections`, `lead: number`, `trail: badge`, `detail: full`) — numbered sequence of upcoming stops with ETA and status badges (Onfleet, Spoke Route Planner).
- **actions**
  - `Actions` (`arrange: strip`, `emphasis: hero`) — "Navigate" and "Arrived at stop" primary controls (DoorDash Dasher, Onfleet, Spoke Route Planner).

### Screen 3: Stop delivery & Proof of Delivery screen (Driver / Courier)

- **header**
  - `Header` (`detail: full`, `trail: badge`) — stop number, recipient name, and required-POD status pill (Onfleet, DoorDash Dasher).
- **facts**
  - `Address` (`detail: full`) — drop-off address, access/gate note, and masked call/text trigger (Onfleet, DoorDash Dasher).
  - `KeyValue` (`arrange: rows`, `detail: full`, `labels: key`) — parcel IDs, package count, delivery type (Leave at door / Hand to recipient / Adult signature), and special instructions (FedEx, Onfleet, DoorDash Dasher).
- **collection**
  - `Checklist` (`lead: check`, `trail: badge`, `detail: full`) — required POD gates (Barcode scanned, Photo captured, Signature or PIN verified) showing which gates remain before completion unlocks (Onfleet, Spoke Dispatch).
  - `Camera` (`aspect: wide`, `detail: full`) paired with inline `Photo` (`aspect: wide`, `detail: brief`) — capture geotagged drop-off photo, barcode scan, or ID scan with an immediate thumbnail preview so drivers can verify clarity before submitting (Onfleet, Spoke Dispatch, DoorDash Dasher).
  - `Signature` (`paperwork` pack; `detail: full`) — interactive finger/stylus signature capture pad with dated stamp and local copy for required recipient sign-off (Onfleet, Spoke Dispatch, FedEx Delivery Manager).
  - `Field` (`detail: full`, `lead: icon`) — 4-digit recipient hand-off PIN input or driver drop-off note (DoorDash Dasher, Onfleet).
- **actions**
  - `Actions` (`arrange: rows`, `emphasis: hero`) — "Complete delivery" (primary, gated on required POD) and "Cannot deliver" (secondary, opens failure-reason `Sheet` with `Choice` + `Camera`) (Onfleet, Spoke Dispatch, DoorDash Dasher).

### Screen 4: Live delivery & POD receipt screen (Recipient)

- **header**
  - `Header` (`detail: full`, `trail: badge`) — carrier/merchant name, tracking reference, and live status pill (FedEx Delivery Manager, Onfleet, Spoke, Shop).
- **highlight**
  - `DeliveryTracker` (`emphasis: hero`, `detail: full`, `media: avatar`) — live courier and destination on a map with dynamic ETA, current step, and masked courier contact, commonly layered beneath a draggable status `Sheet` (`detail: full`, `overflow: peek`) so recipients can inspect milestones and courier details without losing map context (FedEx Delivery Manager, Onfleet, Spoke, Shop, DoorDash on Mobbin).
  - `Steps` (`arrange: strip`, `detail: brief`, `trail: check`) — milestone progress bar (Dispatched -> Out for delivery -> Next stop -> Delivered); use before live map unlocks (Spoke, FedEx).
  - `HandoffReceipt` (`detail: full`) — delivered hand-off confirmation showing reference, courier/carrier, timestamp, and drop-off outcome; use once completed (Onfleet, FedEx Delivery Manager).
- **facts**
  - `Photo` (`aspect: wide`, `detail: full`) — Picture Proof of Delivery showing where the parcel was left, with caption/timestamp (FedEx Delivery Manager, Onfleet, DoorDash Dasher).
  - `PassCard` (`detail: full`, `emphasis: normal`) — 4-digit hand-off PIN display or retail hold-location pickup QR code; use when recipient verification or third-party pickup is active (DoorDash Dasher, FedEx Delivery Manager).
- **actions**
  - `Actions` (`arrange: strip`, `emphasis: normal`) — "Delivery instructions", "Hold at location", "Pre-sign", or "Report an issue" (FedEx Delivery Manager, Onfleet).

## Motion

- **Hand-off (dispatching route to driver, advancing to next stop, or recipient tracking link updating — 60fps.design, Mobbin):** A subtle pulsing geolocation beacon on the active courier pin paired with progressive vector path drawing communicates live travel progress and stop sequence; when a dispatcher sends a route or a driver completes a stop and hands off the POD receipt to the recipient, the status card expands smoothly to drop in the Proof of Delivery thumbnail. Existing signatures: `route_draw` (drawing the multi-stop path on route load/re-optimization) and `record_arrive` (new dispatched stop landing in driver queue or POD receipt/photo arriving on recipient/dispatcher views).
- **Confirm (completing a stop / verifying PIN or photo — 60fps.design):** Crisp shutter-to-thumbnail drop-in when capturing a drop-off photo and a morphing checkmark confirmation when transitioning from "In Transit" to "Delivered" once all POD gates pass, followed by automatic advance to the next stop. Existing signature: `check_burst`.
- **Refusal (incomplete POD gate, wrong barcode, or disallowed pre-sign):** Locked primary button with inline highlight on the missing POD gate or clear error banner on barcode/PIN mismatch. Existing signature: `none`.

## Copy patterns

- **Titles:** "Active route", "Stop 4 of 18", "Proof of delivery", "Out for delivery", "Delivered", "Delivery attempt failed".
- **Primary action labels:** "Optimize & dispatch", "Start route", "Navigate", "Arrived at stop", "Take drop-off photo", "Complete delivery", "Cannot deliver", "Hold at pickup location".
- **Empty lines:** "No stops assigned yet. Import stops or assign a route to begin." / "Route complete — 18 of 18 stops finished." / "Your driver hasn't started the route yet. Live tracking will appear once they depart."
- **Waiting / offline lines:** "Saved offline — photos and status will sync when connection returns." / "Driver is 1 stop away — arriving in ~6 min." / "Waiting for driver to accept route."

## Edge cases

- **Cellular dead zones at drop-off (basements, rural driveways, concrete garages):** Driver must be able to capture photos, signatures, and barcode scans offline, mark the stop done, and continue the route without blocking; sync must reconcile timestamps and GPS coordinates captured at the moment of drop-off rather than at upload time.
- **Wrong-address GPS vs. geofence mismatch:** When a driver tries to complete a delivery far from the pinned address (e.g., >150m away), warn with a confirmation prompt ("You appear to be away from the drop-off pin — confirm location?") to prevent misdeliveries while allowing legitimate overrides (new developments, large campuses).
- **Recipient unavailable for PIN / signature / adult ID:** Provide a clear, time-bounded escalation path ("Cannot collect PIN" -> masked call/text -> fallback photo or failed-attempt return) so drivers are never trapped on a locked POD screen.
- **Multi-parcel stops (1 address, 4 barcodes):** Require scanning or accounting for all parcels at the stop and allow partial delivery / partial exception (e.g., 3 delivered, 1 damaged/missing) rather than forcing all-or-nothing status.
- **Mid-route re-optimization or stop cancellation:** If a dispatcher adds an urgent stop or a recipient redirects to a hold location while the driver is already en route, surface a clear non-destructive update banner on the driver's app rather than silently reordering the active stop.
- **Privacy & masked contact expiration:** Masked phone/SMS relays between driver and recipient must automatically expire shortly after delivery completion, and POD photos should avoid exposing sensitive IDs or faces when only porch/parcel placement is needed.
