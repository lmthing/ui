# Order Tracking (`order_track`)

Job: Keep a buyer informed from order placement through live transit to verified handoff, while letting fulfillment staff advance milestones and resolve exceptions. Roles: Customer, Fulfillment / Merchant.

## References

| App | Platform | Source URL | What we looked at |
| --- | --- | --- | --- |
| DoorDash | iOS / Android / Web | https://help.doordash.com/ | Live vector map with animated courier pin, rolling ETA window, 4-stage milestone bar, draggable bottom sheet with Dasher profile/rating/vehicle, masked call/chat actions, stacked-order detour notice, drop-off photo and post-delivery rating/tip loop. |
| Uber Eats | iOS / Android / Web | https://help.uber.com/ | Upper-half live map with restaurant/courier/drop-off pins and route polyline, bold ETA countdown header, segmented stage tracker, courier card with vehicle/plate and call/chat shortcuts, post-checkout tip adjustment, OS Live Activity strip, merchant-delivered fallback. |
| Shop (by Shopify) | iOS / Android | https://help.shop.app/ | Multi-merchant order list, transit map for carrier parcels, vertical/horizontal milestone timeline (`Order placed` → `Shipped` → `Out for delivery` → `Delivered`), "Predicted by Shop" ML-adjusted dates, copyable tracking number + carrier deep link, in-store pickup QR/code, email-synced order import. |
| Amazon | iOS / Android / Web | https://www.amazon.com/gp/help/customer/display.html | Progressive disclosure from carrier milestone bar to live map at ≤10 stops away, discrete proximity metric ("X stops away"), driver name/photo surfaced on final approach, Photo on Delivery thumbnail with full-screen inspection modal, self-service missing-package help. |
| DoorDash (App Store) | iOS | https://apps.apple.com/us/app/doordash-food-grocery-more/id719972451 | Shipped iOS real-time delivery tracking screens with iOS Live Activities and Dynamic Island persistent ETA strips. |
| Uber Eats (App Store) | iOS | https://apps.apple.com/us/app/uber-eats-food-delivery/id1058959277 | Shipped iOS live map and stage-progress tracking for restaurant and convenience deliveries. |
| Shop (App Store) | iOS | https://apps.apple.com/app/shop-all-your-favorite-brands/id1223471316 | Shipped iOS multi-merchant parcel tracking hub, map transit view, and carrier checkpoint timelines. |
| Amazon Shopping (App Store) | iOS | https://apps.apple.com/us/app/amazon-shopping/id297606951 | Shipped iOS package dispatch, transit milestones, and final-approach delivery verification screens. |
| Route (App Store) | iOS | https://apps.apple.com/us/app/route-package-tracker/id1481227656 | Shipped iOS cross-retailer package tracker aggregating multi-carrier visual maps and unified delivery notifications. |
| 60fps.design | iOS / Web | https://60fps.design | Real-world iOS delivery-map micro-interactions: coordinate-eased marker interpolation, directional bearing rotation, dynamic camera reframing, and spring-physics bottom sheets. |
| Apple HIG | iOS / Web | https://developer.apple.com/design/human-interface-guidelines/feedback | Keep waiting, stale telemetry, verified handoff receipts, and cancellations verbally and visually distinct. |

## Common flow

### Customer

1. **Orders hub (entry)**
   - Top to bottom: page header with search/filter, active-order summary banner or pinned cards showing store/item thumbnail and live stage, chronological list of past orders.
   - Primary action: Open an active order (`Track order`).
   - Next: Navigates to the **Live order tracking** screen.
2. **Live order tracking**
   - Top to bottom: compact header with order title and help/support action, primary status & ETA hero (rolling window, arrival clock, or stop count), visual tracker (live map with route polyline and courier pin, or milestone timeline for parcel/pickup), contextual alert banner when delayed or stacked, courier/carrier card with contact shortcuts (masked call/chat or carrier link), collapsible order items and drop-off instructions.
   - Primary action: Contact courier/support (`Message courier` / `Call`) or confirm arrival for pickup (`I'm here`).
   - Next: Opens in-app courier chat sheet, updates continuously via telemetry until handoff, then transitions to **Delivered & verification**.
3. **Delivered & verification**
   - Top to bottom: confirmation header (`Delivered`), expandable proof-of-delivery photo (porch/lobby drop-off), timestamp and drop-off location facts, quick rating and optional tip adjustment, secondary order receipt link and issue-reporting entry.
   - Primary action: Submit rating / tip (`Done` or `Submit rating`) or inspect full receipt (`View receipt`).
   - Next: Closes the tracking loop and returns to the Orders hub or opens the itemized receipt (`OrderSummary`).

### Fulfillment / Merchant

1. **Active fulfillment queue**
   - Top to bottom: header with filter chips by stage (`New`, `Preparing`, `Ready`, `Out for delivery`), queue of active orders with elapsed time, customer name, fulfillment mode (delivery vs. pickup), and item count.
   - Primary action: Open an order or advance its next stage (`Start preparing` / `Mark ready`).
   - Next: Updates the order's milestone and pushes a live status change to the customer.
2. **Order fulfillment detail**
   - Top to bottom: header with order reference and fulfillment mode badge, interactive stage tracker with one-tap stage advancement, itemized pick/pack list, customer delivery instructions or pickup bay/code, proof-of-delivery photo capture (for courier handoff).
   - Primary action: Advance to next stage (`Mark picked up` / `Confirm delivery`).
   - Next: Logs timestamped milestone, triggers customer notification, and moves order to completed history.

## States

### Customer

- **Empty**: No active orders. Good apps show a calm illustration or icon, a short line stating there are no active deliveries, and a primary CTA to browse/shop or manually add a tracking number (Shop). Past orders remain accessible below.
- **Waiting**: Two distinct waiting sub-states:
  - *Pre-confirmation / awaiting carrier scan*: Shows `Order placed` or `Waiting for merchant` with a quiet progress bar and an expected confirmation window, avoiding a misleading empty map.
  - *In-transit / preparing*: Shows the live stage bar and ETA window (DoorDash, Uber Eats) or carrier checkpoints with predicted date (Shop); map appears only once GPS telemetry or carrier hub scans exist.
- **Error**: Lost telemetry, stale carrier feed, or network drop. Good apps keep the last known stage and timestamp visible, display a warning banner (`Live location paused — last updated 3 min ago`), and provide a manual refresh or fallback carrier link rather than blanking the tracker.
- **Refusal**: Order cancelled by merchant, delivery address undeliverable, or driver unable to complete drop-off. Good apps replace the progress bar with a clear bad-tone status banner explaining the reason, refund/credit status, and direct actions (`Reorder`, `Contact support`).
- **Success**: Delivery completed or pickup collected. Good apps immediately flip from active motion/ETA to a calm `Delivered` state with exact completion time, expandable proof-of-delivery photo (Amazon, DoorDash), and a low-friction rating/tip prompt.

### Fulfillment / Merchant

- **Empty**: No open orders in the selected queue filter. Shows a quiet empty state (`All orders caught up`) with a quick switch to completed orders.
- **Waiting**: Order ready and awaiting courier pickup or customer arrival. Shows a prominent pickup code/bay and elapsed wait timer so staff can hand off quickly.
- **Error**: Failed status update or photo upload retry. Retains the captured photo locally and offers a one-tap retry without losing the current stage.
- **Refusal**: Item out of stock or merchant cannot fulfill. Requires selecting a reason or substitution before cancelling so the customer receives an accurate explanation.
- **Success**: Handoff verified with timestamp (and optional photo). Shows a brief confirmation toast and clears the order from the active queue.

## Where apps differ and why

- **Live map vs. milestone-only tracker** — **SLOT** (`highlight`):
  A: Full-bleed or upper-half interactive live map with animated courier icon and route polyline (DoorDash, Uber Eats), fits when a dedicated courier streams real-time GPS over a 15–60 minute window;
  B: Compact carrier milestone timeline with optional static/approximate hub map that only upgrades to live map on final approach (Shop, Amazon), fits when fulfillment spans days across third-party carriers.
- **ETA representation** — **SLOT** (`summary`):
  A: Rolling time window or live minute countdown (`12–17 min`, `Arriving by 7:14 PM`) (DoorDash, Uber Eats), fits when urban traffic and kitchen prep vary minute to minute;
  B: Discrete proximity count (`3 stops away`) or predicted calendar date (`Predicted by Shop: Thu, May 14`) (Amazon, Shop), fits when route re-ordering or multi-day parcel transit makes exact minutes unreliable.
- **Courier identity & direct contact** — **OPTION**:
  A: Prominent courier card with photo, first name, rating, vehicle description, and masked call/chat buttons (DoorDash, Uber Eats), fits when human-to-human handoff coordination (gate codes, lobby meetups) prevents failed deliveries;
  B: Minimal or hidden driver identity until final approach, routing all questions through merchant/platform support (Amazon, Shop), fits when high-volume parcel routes make direct driver messaging unsafe or impractical.
- **Post-delivery tip adjustment** — **OPTION**:
  A: In-flight and post-delivery tip modification paired with courier rating (DoorDash, Uber Eats), fits when tipping is tied to live service quality and courier compensation;
  B: No tipping surface; post-delivery screen focuses solely on proof photo and delivery-quality thumbs up/down (Amazon, Shop), fits when parcel shipping is pre-priced.
- **Multi-order aggregation vs. single-store tracking** — **OPTION**:
  A: Cross-merchant inbox sync and manual tracking-number import (Shop), fits when the app is a universal post-purchase wallet;
  B: Single-platform active-order pinning with in-app reorder loop (DoorDash, Uber Eats, Amazon), fits when checkout and fulfillment live in the same marketplace.

## Slot alternatives (mapped to our catalog)

### Screen 1: Orders hub (Customer)

- `header`
  - `Header` (`emphasis:normal`, `detail:brief`, `trail:none`) — standard orders page title; fits all apps (DoorDash, Uber Eats, Shop, Amazon).
  - `Search` (`emphasis:quiet`, `detail:brief`) — when users track many historical orders or search by merchant/item (Shop, Amazon).
- `summary`
  - `Banner` (`emphasis:normal`, `tone:neutral`, `lead:icon`, `trail:chevron`) — compact pinned active-delivery strip above past orders, mirroring persistent OS Live Activities / Dynamic Island trackers (Uber Eats, DoorDash iOS).
  - `Stats` (`emphasis:quiet`, `figures:short`, `arrange:strip`) — count of active vs. arriving-today shipments for multi-package buyers (Shop, Route).
- `collection`
  - `List` (`arrange:rows`, `group:sections`, `lead:thumb`, `trail:badge`, `detail:full`) — active orders grouped above past orders with store/item thumbnail and status badge (DoorDash, Uber Eats, Shop, Amazon).
  - `Card` (`arrange:strip`, `overflow:peek`, `media:thumb`, `emphasis:normal`) — horizontal carousel of active cross-retailer shipments at the top of the hub (Shop, Route iOS).
- `actions`
  - `Button` (`emphasis:quiet`, `lead:icon`) — add a tracking number manually when an order was not auto-synced (Shop).

### Screen 2: Live order tracking (Customer)

- `header`
  - `Header` (`emphasis:normal`, `detail:brief`, `trail:badge`) — merchant name, order reference, and help shortcut (DoorDash, Uber Eats, Shop).
- `summary`
  - `Hero` (`emphasis:hero`, `detail:full`, `figures:short`, `tone:neutral`) — bold ETA window or arrival time with current stage subtitle (DoorDash, Uber Eats).
  - `OrderStatus` (`emphasis:normal`, `detail:full`, `media:none`) — milestone bar with timestamps for parcel (`style:"carrier"`) or pickup (`style:"pickup"`) orders without live GPS (Shop, Amazon pre-10-stops).
  - `Progress` (`emphasis:normal`, `labels:key`, `tone:neutral`) — lightweight segmented progress bar paired below an ETA headline (DoorDash, Uber Eats).
- `highlight`
  - `DeliveryTracker` (`emphasis:hero`, `aspect:wide`, `media:thumb`, `detail:full`) — live courier + destination map with ETA, route polyline, current step, and dynamic camera framing that opens on the full route and zooms tighter onto courier + drop-off on final approach (DoorDash, Uber Eats, Amazon ≤10 stops).
  - `MapPins` (`emphasis:normal`, `aspect:wide`, `detail:brief`) — approximate parcel transit hub map across carriers without live vehicle telemetry (Shop, Route iOS).
  - `Timeline` (`arrange:rows`, `group:dates`, `lead:check`, `detail:full`) — chronological carrier scan checkpoints when no map is available (Shop, Amazon).
- `context`
  - `Banner` (`emphasis:normal`, `tone:warn`, `lead:icon`) — proactive delay explanation, stacked-order detour notice (`1 stop ahead of you`), or merchant-delivered fallback (DoorDash, Uber Eats).
  - `Profile` (`emphasis:normal`, `media:thumb`, `detail:full`, `trail:none`) — courier avatar, name, rating, and vehicle description (DoorDash, Uber Eats, Amazon final approach).
- `facts`
  - `KeyValue` (`arrange:rows`, `detail:full`, `labels:all`) — carrier name, copyable tracking number, drop-off preference (`Leave at door`), and gate code (Shop, DoorDash).
  - `OrderSummary` (`emphasis:quiet`, `detail:brief`, `figures:exact`) — collapsible itemized receipt and order total (DoorDash, Uber Eats).
- `actions`
  - `Actions` (`arrange:strip`, `emphasis:normal`, `lead:icon`) — thumb-zone masked `Message` and `Call` courier buttons, or `I'm here` for pickup (DoorDash, Uber Eats, Shop pickup).
  - `Sheet` (`emphasis:normal`, `detail:full`) — draggable bottom sheet housing status, courier card, and details over the map (DoorDash, Uber Eats).
  - `Bubbles` (`emphasis:normal`, `detail:full`) — in-app masked courier chat thread launched from the message action (DoorDash, Uber Eats).

### Screen 3: Delivered & verification (Customer)

- `header`
  - `Success` (`emphasis:hero`, `tone:good`, `detail:full`) — immediate `Delivered` confirmation with timestamp and drop-off spot (DoorDash, Uber Eats, Amazon).
- `highlight`
  - `Photo` (`aspect:wide`, `media:cover`, `detail:brief`) — expandable proof-of-delivery drop-off photo (Amazon, DoorDash).
- `facts`
  - `OrderSummary` (`emphasis:normal`, `detail:full`, `figures:exact`) — full itemized breakdown, fees, and payment method (DoorDash, Uber Eats, Shop).
  - `KeyValue` (`arrange:rows`, `detail:brief`, `labels:key`) — delivery timestamp, carrier reference, and drop-off location (Amazon, Shop).
- `related`
  - `Review` (`emphasis:normal`, `detail:brief`) — quick star or thumbs rating for the delivery and merchant (DoorDash, Uber Eats, Amazon).
  - `MISSING:TipSelector` — preset tip percentages/amounts computed from order subtotal plus a custom amount input (`{ subtotal, currency, presets, selected, customAmount }`); appears in DoorDash and Uber Eats for post-delivery and in-flight tip adjustment; cannot be expressed cleanly with `Choice` or `AmountPad` alone because preset labels dynamically calculate currency amounts from the subtotal and toggle with a custom input.
- `actions`
  - `Actions` (`arrange:strip`, `emphasis:normal`) — `Done`, `View receipt`, and `Report an issue` (DoorDash, Uber Eats, Amazon, Shop).

### Screen 4: Fulfillment queue & detail (Fulfillment / Merchant)

- `header`
  - `FilterBar` (`arrange:strip`, `overflow:peek`) — filter active orders by fulfillment stage (`New`, `Preparing`, `Ready`).
- `collection`
  - `WorkQueueRow` (`arrange:rows`, `lead:icon`, `trail:badge`, `detail:full`) — active fulfillment tickets with elapsed time and mode.
- `highlight`
  - `OrderStatus` (`emphasis:hero`, `detail:full`, `tone:neutral`) — seller-side milestone control with one-tap next-stage advancement (`seller: true`).
  - `Camera` (`aspect:wide`, `detail:brief`) — courier proof-of-delivery photo capture before marking delivered (DoorDash, Amazon).
- `facts`
  - `Checklist` (`arrange:rows`, `lead:check`, `detail:full`) — item pick/pack verification list.
  - `KeyValue` (`arrange:rows`, `labels:all`) — drop-off instructions, pickup code, or bay number.
- `actions`
  - `Button` (`emphasis:hero`, `tone:good`) — primary stage advancement CTA (`Mark ready`, `Confirm delivery`).

## Motion

- **Hand-off (stage advance / courier pickup / map reveal)**: Apps use coordinate-eased interpolation to glide the courier marker smoothly along the route polyline, subtly rotating the vehicle marker to match directional bearing on turns rather than hard-jumping GPS points (`60fps.design`, DoorDash, Uber Eats). The map camera dynamically reframes—zooming out for the full route overview on entry and easing into a tighter courier-to-destination frame on final approach—while the companion bottom sheet (`Sheet`) uses spring-physics drag/collapse and smooth vector stage transitions (`Preparing` → `On the way` → `Delivered`). Fits `route_draw` for path/route reveal and `record_arrive` when a new tracking checkpoint or courier card enters the sheet.
- **Confirm (delivery completed / pickup verified)**: When the order flips to `Delivered`, the active pulse/spinner resolves into a crisp completion checkmark and reveals the proof photo cleanly (DoorDash, Uber Eats, Amazon). Fits `check_burst` on the delivered state and `ring_fill` if a radial progress ring completes.
- **Refusal (cancellation / failed drop-off / lost GPS)**: Apps avoid bouncy or celebratory motion; they swap in a steady warning/error banner with an immediate state settle so the user focuses on recovery actions. Fits `none`.

## Copy patterns

- **Screen titles**: `Your order`, `Track delivery`, `Orders`, `Order details`.
- **Stage & ETA headlines**: `Preparing your order`, `Arriving in 12–17 min`, `3 stops away`, `Out for delivery — arriving today`, `Ready for pickup at Bay 4`, `Delivered at 7:18 PM`.
- **Primary action labels**: `Track order`, `Message courier`, `Call courier`, `I'm here`, `Copy tracking number`, `Mark ready`, `Confirm delivery`, `Report an issue`.
- **Waiting lines**: `Waiting for the store to confirm your order.`, `Label created — waiting for carrier scan.`, `Your courier has one stop ahead of you.`, `Live location paused — showing last known update.`
- **Empty lines**: `No active deliveries right now.`, `Orders you place will appear here automatically.`, `All orders caught up.`

## Edge cases

- **Merchant-fulfilled / no-GPS deliveries**: Restaurants using their own drivers (DoorDash, Uber Eats) or untracked postal mail cannot render a live map; fall back cleanly to `OrderStatus` + restaurant/carrier contact without showing a broken map frame.
- **Stacked / batched deliveries**: When a courier drops off another order first, explicitly disclose the detour (`1 stop ahead of you`) in a quiet banner so the customer does not assume the courier is lost.
- **Non-monotonic proximity ("stops away" ticking up)**: Dynamic route re-optimization (Amazon) can increase stop count or push ETA back; update the estimate transparently with a brief reason when delayed rather than silently jumping backward without context.
- **Split shipments**: One checkout order can split into multiple parcels with independent carriers and delivery dates (Amazon, Shop); represent each shipment with its own `OrderStatus` / `DeliveryTracker` card linked to the shared `OrderSummary`.
- **Pickup & locker handoffs**: In-store or curbside pickup replaces the map with a pickup code/QR, bay label, and an `I'm here` check-in button (`OrderStatus` pickup style) instead of courier telemetry.
- **Missing or incorrect proof photo**: Delivered-status disputes need an immediate `Photo` expansion paired with a low-friction `Report an issue` path (`Missing item`, `Wrong address`, `Not delivered`).
- **Stale / offline background state**: Mobile users check tracking intermittently and via lock-screen Live Activities; always display a `Last updated` timestamp when telemetry is >2 minutes old and refresh automatically on foreground resume.

## Blueprint mapping

- The synthesized blueprint in `packages/ui/src/catalog/flows/order_track.ts` uses the core `flowSlotFamilies` components and declared shared axes: `Card` / `HandoffReceipt` in `live_tracking.highlight` stand in for `DeliveryTracker` / `OrderStatus`, `Banner` / `Stats` cover `summary` ETA windows vs. stop counts, `Timeline` / `List` cover checkpoints and itemized receipts in `related`, and `Chips` / `Choice` cover post-delivery tipping until [TipSelector](../components/TipSelector.md) is implemented. [DispatchTimeline](../components/DispatchTimeline.md) is not used by `order_track`.

[Played gallery flow at 390 px](../evidence/order_track-390.png) (calm light, simulated records).
