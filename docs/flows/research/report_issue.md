# Report Issue (report_issue)

Job: Let a reporter file a problem tied to a real record or place, route it through triage, and track it to a verified resolution. Roles: Reporter (customer, tenant, operator, or teammate filing the problem), Triage/Agent (support specialist, dispatcher, or team goalie reviewing and routing), Resolver (technician, host, or engineer executing the fix or settlement).

## References

| App | Platform | Source URL | What we looked at |
| :--- | :--- | :--- | :--- |
| Linear | Web, Desktop, iOS | https://linear.app/docs/triage | Team triage inbox, external issue intake, accept/decline/duplicate/snooze actions, and triage rotation ownership. |
| MaintainX | iOS, Android, Web | https://www.getmaintainx.com/ | Frontline work-request intake via mobile app or QR portal, photo/asset attachment, manager approval queue, and work-order conversion. |
| Uber Help | iOS, Android, Web | https://help.uber.com | Trip-anchored issue reporting, guided category trees, safety incident escalation, and support message tracking. |
| DoorDash Help | iOS, Android, Web | https://help.doordash.com/consumers/s/ | Order-anchored missing/wrong-item checklist, photo verification, automated instant credit/refund offers, and live-agent escalation. |
| Airbnb Resolution Center | Web, iOS, Android | https://www.airbnb.com/resolutions | Reservation-scoped refund and damage claims, evidence upload, 24-hour counterparty response window, counter-offers, and platform mediation. |
| Intercom | Web, iOS, Android | https://www.intercom.com/ | Conversational issue intake in Messenger, structured ticket forms, agent conversion from chat to tracked ticket, and live customer status updates. |
| Linear Mobile (App Store) | iOS | https://apps.apple.com/app/linear-mobile/id6443596004 | Shipped iOS dark-mode issue lists, filtered inbox streams, quick issue creation, markdown comments, and compact priority/sync indicators. |
| MaintainX (App Store) | iOS | https://apps.apple.com/app/maintainx-cmms-eam/id1386178385 | Shipped iOS operations overview, work-order priority/status rows, QR/barcode asset scanner, step-by-step safety checklists, and photo/voice frontline attachments. |
| DoorDash & Uber (App Store) | iOS | https://apps.apple.com/app/doordash-food-grocery-more/id719972451 | Shipped consumer order/trip hubs (`https://apps.apple.com/app/uber-request-a-ride-and-more/id368677368`) showing live delivery/trip context cards and rapid entry into order-anchored help. |
| Refero (Support & Help) | Web / iOS | https://refero.design | Curated Support & Help and ticket-tracking layouts from Linear and Intercom featuring search-first help browsers, structured topic lists, and floating support triggers. |
| Mobbin (Apps & Flows) | iOS / Web | https://mobbin.com/browse/apps | Cataloged mobile screens for Airbnb, Uber, DoorDash, and Linear comparing guided help trees against inbox-style triage flows. |
| 60fps.design & Godly | iOS / Web | https://60fps.design | Motion references for swipe-to-triage list gestures with parallax action icons, row collapse on resolve, and Linear-style weightless modal/tab transitions (`https://godly.website`). |

## Common flow

### Reporter
1. **Anchor the issue**: Pick the affected trip, order, reservation, asset, or workspace area before describing the problem. Top to bottom: page header, search or recent-records list (or QR/camera scan in field ops), and a row tap that advances into the report. Primary action: select the target record (or tap "Report general issue" when unanchored). Next: opens category selection.
2. **Classify the problem**: Narrow the issue via a structured category tree or item checklist so routing and policy checks run automatically. Top to bottom: header with anchored record summary, category choices or line-item checklist, optional short guidance banner. Primary action: continue with selected reason. Next: opens details & evidence capture (or an instant self-serve resolution screen when policy allows).
3. **Describe and attach evidence**: Supply a concise description, photos/receipts, urgency, or requested settlement amount. Top to bottom: header with selected category pill, structured fields (summary, details, optional amount/priority), camera/file attachment strip, and submit bar. Primary action: "Submit report". Next: shows a hand-off receipt with a tracking reference and transitions to the live status thread.
4. **Track and verify resolution**: Follow status changes, answer clarifying questions, and accept, counter, or reopen the proposed outcome. Top to bottom: header with ticket reference and status, hand-off/SLA summary banner, timeline or message thread, proposed resolution card (when ready), and reply/decision actions. Primary action: "Accept resolution" (or "Send reply" while open). Next: closes the case with a receipt or reopens it back to the responder queue.

### Triage / Agent
1. **Review incoming queue**: Scan unowned reports ordered by urgency, SLA risk, or arrival time. Top to bottom: header with queue count, filter and sort bar, SLA risk banner (if any breached), and a scannable queue list showing reporter, subject, category, and wait time. Primary action: open next report. Next: opens the triage workspace for that report.
2. **Triage and route**: Verify impact against reporter urgency, check for duplicates, and accept/route, decline, snooze, or link to an existing canonical record. Top to bottom: header with report reference, reporter summary and evidence gallery, triage decision controls (priority, duplicate linker, assignee/team), and decision actions. Primary action: "Accept & route" (or "Convert to work order"). Next: moves the item into the active work queue and notifies the reporter.

### Resolver
1. **Execute and document fix**: Inspect the routed work order or claim, communicate with the reporter if needed, and record proof of completion or a settlement offer. Top to bottom: header with priority and due target, anchored asset/order facts, evidence gallery, procedure checklist or thread, and outcome form. Primary action: "Submit resolution" (or "Send offer"). Next: notifies the reporter to verify or accept, and logs a receipt.

## States

- **Empty**
  - *Reporter*: No open issues yet; show a calm empty state explaining how to report a problem from a recent trip, order, or asset, with one direct action to start a report (Uber Help, MaintainX).
  - *Triage/Agent*: Inbox zero; show a quiet confirmation that all incoming reports are triaged, with a shortcut to view recently closed or snoozed items (Linear).
  - *Resolver*: No assigned work orders or claims; show an empty queue state with a filter reset or link to unassigned team work (MaintainX).
- **Waiting**
  - *Reporter*: After submission, show an explicit hand-off state ("Sent to support · Usually replies within 24 hours" or "Waiting on guest · 24h window") with the reference ID so the reporter knows it is not lost (Uber Help, Airbnb, Intercom).
  - *Triage/Agent*: Snoozed or awaiting reporter clarification; badge the row as waiting on reporter and dim its queue urgency until a reply arrives (Linear, Intercom).
  - *Resolver*: Waiting on parts, third-party review, or reporter sign-off on a proposed fix; show current stage and elapsed wait time (MaintainX, Airbnb).
- **Error**
  - *Reporter*: Failed photo upload, offline submit, or missing required field; preserve the draft locally, highlight the exact missing field or failed attachment, and offer an inline retry without clearing text (MaintainX offline queue, DoorDash).
  - *Triage/Agent*: Assignment or routing conflict (another agent already claimed the ticket); show a non-destructive warning banner with a one-tap refresh to load the latest state (Intercom, Linear).
  - *Resolver*: Failed status update or evidence upload; keep entered notes/checklist state intact and allow immediate retry (MaintainX).
- **Refusal**
  - *Reporter*: Out-of-window claim (e.g., past Airbnb's 60-day checkout window), disallowed category (e.g., trying to modify reservation dates in Resolution Center), or automated refund denial (DoorDash); explain the exact policy boundary in plain language and offer the valid escape hatch (e.g., "Change reservation" or "Chat with support").
  - *Triage/Agent*: Declining a report or closing as duplicate; require a brief explanation or link to the canonical issue so the reporter understands why and still receives updates (Linear).
  - *Resolver*: Unable to complete fix or counterparty declines reimbursement; capture a structured reason and offer escalation (e.g., "Ask platform to step in" in Airbnb, or reassign in MaintainX).
- **Success**
  - *Reporter*: Clear submission confirmation with ticket number and expected response window; at close, show final resolution summary (credit issued, refund sent, or repair verified) with a persistent receipt (DoorDash, Airbnb, MaintainX).
  - *Triage/Agent*: Brief non-blocking confirmation when an item is accepted, routed, or merged, advancing immediately to the next item in the queue (Linear).
  - *Resolver*: Resolution saved and verified; update work order badge to resolved and return to active queue (MaintainX).

## Where apps differ and why

- **Intake entry**:
  - A: Record-first anchored intake — user picks a past trip, order, or reservation before choosing a problem (Uber Help, DoorDash Help, Airbnb), fits when every issue belongs to a discrete transaction or booking;
  - B: Freeform or asset-scanned intake — user starts from a global "+ Report" button or scans a QR code on physical equipment (Linear, MaintainX, Intercom), fits when issues arise from ongoing systems, shared facilities, or live conversations.
  - Marked: **OPTION** (changes step ordering and required context).
- **Problem capture structure**:
  - A: Guided decision tree or line-item checklist (Uber Help, DoorDash Help), fits when high-volume consumer issues map to deterministic policies or automated refunds;
  - B: Structured form with title, free-text description, priority, and media attachments (Linear, MaintainX, Airbnb), fits when issues are varied and require human triage;
  - C: Conversational chat that escalates into a tracked ticket (Intercom), fits when reporters need interactive troubleshooting before a formal ticket is opened.
  - Marked: **SLOT** (`collection` / `facts` on the Classify & Describe screens).
- **Resolution path**:
  - A: Instant automated settlement offering credit vs. refund immediately after intake (DoorDash Help), fits when policy rules and account history allow zero-touch resolution;
  - B: Peer-to-peer negotiation with timed escalation to platform mediation (Airbnb Resolution Center), fits two-sided marketplaces where both parties hold evidence;
  - C: Internal triage queue converting reports into tracked work orders or engineering issues (Linear, MaintainX, Intercom), fits teams managing operational backlogs and SLAs.
  - Marked: **OPTION** (changes roles involved and post-submit screens).
- **Triage queue presentation**:
  - A: Dense keyboard-driven inbox list with inline triage shortcuts (Linear), fits high-throughput internal teams triaging dozens of items daily;
  - B: Card-based mobile queue highlighting priority, asset photo, and location (MaintainX), fits field supervisors reviewing visual maintenance reports on phones.
  - Marked: **SLOT** (`collection` on the Triage Queue screen).
- **Status tracking view**:
  - A: Linear milestone timeline plus a receipt card (Airbnb, MaintainX), fits multi-stage physical repairs or financial settlements;
  - B: Threaded conversation with inline status change events (Intercom, Uber Help, Linear), fits iterative back-and-forth with support or teammates.
  - Marked: **SLOT** (`collection` on the Track & Verify screen).

## Slot alternatives (mapped to our catalog)

### Screen 1: Reporter — Anchor the issue
- `header`:
  - `Header` (`emphasis=normal`, `detail=brief`) — standard top bar with back navigation; fits all consumer and B2B flows (Uber Help, DoorDash, MaintainX).
- `summary`:
  - `Banner` (`tone=neutral`, `emphasis=quiet`, `detail=brief`) — short helper prompt reminding the user to pick the affected record or message the other party first (Airbnb).
- `collection`:
  - `List` (`arrange=rows`, `lead=thumb`, `trail=chevron`, `detail=full`, `group=dates`) — chronological list of recent trips, orders, or stays (Uber Help, DoorDash, Airbnb).
  - `List` (`arrange=rows`, `lead=icon`, `trail=chevron`, `detail=brief`, `group=sections`) — asset or location directory for facility reporting (MaintainX).
  - `Camera` (`aspect=square`, `emphasis=normal`) — QR/asset scanner or immediate photo-first capture on site (MaintainX).
- `actions`:
  - `Actions` (`emphasis=quiet`) — secondary escape hatch such as "Issue not listed" or "Report general problem" (Uber Help, MaintainX).

### Screen 2: Reporter — Classify the problem
- `header`:
  - `Header` (`emphasis=normal`, `detail=brief`) — screen title with back step.
- `context`:
  - `Card` (`detail=brief`, `media=thumb`, `emphasis=quiet`) — pinned mini-summary of the selected order, trip, reservation, or asset (DoorDash, Uber Help, Airbnb).
- `collection`:
  - `List` (`arrange=rows`, `lead=icon`, `trail=chevron`, `detail=brief`, `group=sections`) — branching help-topic tree (Uber Help).
  - `Checklist` (`lead=check`, `trail=value`, `detail=full`) — select specific missing or incorrect line items from an order (DoorDash Help).
  - `Choice` (`arrange=rows`, `detail=full`, `emphasis=normal`) — mutually exclusive claim reasons such as refund, damage, or extra service (Airbnb).
  - `Chips` (`arrange=strip`, `overflow=all`) — fast tag-style category selection for short forms (MaintainX, Linear).
- `actions`:
  - `Button` (`emphasis=hero`) — advance to details or claim summary once a reason/item is chosen.

### Screen 3: Reporter — Describe and attach evidence
- `header`:
  - `Header` (`emphasis=normal`, `detail=brief`) — form title and cancel/back control.
- `facts`:
  - `Field` (`detail=full`, `labels=all`) — short title, asset/location picker, urgency, or requested amount (Linear, MaintainX, Airbnb).
  - `Composer` (`detail=full`) — multi-line problem description with attachment trigger (Intercom, Linear, MaintainX).
  - `Amount` (`figures=exact`, `emphasis=normal`) — live display of requested refund or reimbursement total (Airbnb, DoorDash).
- `related`:
  - `Camera` (`aspect=wide`, `media=thumb`) — capture photo proof directly on mobile (MaintainX, DoorDash).
  - `Gallery` (`arrange=strip`, `aspect=square`, `overflow=peek`) — preview of attached evidence photos before submit (Airbnb, MaintainX).
  - `FileList` (`arrange=rows`, `lead=icon`, `trail=value`) — uploaded receipts, logs, or PDFs (Linear, Airbnb).
- `actions`:
  - `Button` (`emphasis=hero`) — primary submit control ("Submit report" / "Request reimbursement").
  - `Actions` (`emphasis=normal`) — paired "Save draft" and "Submit" controls for longer reports (Linear, MaintainX).

### Screen 4: Reporter — Track and verify resolution
- `header`:
  - `Header` (`emphasis=normal`, `detail=full`) — ticket/case title and reference badge.
- `summary`:
  - `HandoffReceipt` (`detail=full`, `tone=neutral`) — shows who received the report, reference ID, and whether it is `waiting`, `received`, or `returned` (Uber Help, Airbnb, MaintainX).
  - `Banner` (`tone=warn`, `emphasis=normal`) — response-window countdown or SLA notice such as "Host has 24 hours to respond" (Airbnb, Intercom).
- `highlight`:
  - `RequestResolution` (`detail=full`, `media=thumb`) — proposed repair outcome or settlement with evidence and accept/reopen controls (MaintainX, Airbnb).
  - `Success` (`emphasis=hero`, `tone=good`) — instant credit/refund confirmation when resolved automatically (DoorDash Help).
- `collection`:
  - `RequestThread` (`detail=full`, `media=thumb`) — unified timeline of status updates and replies (Intercom, MaintainX, Uber Help).
  - `Timeline` (`group=dates`, `lead=icon`, `detail=brief`) — milestone progression from submitted to triaged, in progress, and resolved (Airbnb, MaintainX).
  - `Bubbles` (`lead=avatar`, `detail=full`) — lightweight back-and-forth messaging with an agent or host (Intercom, Airbnb).
- `actions`:
  - `Composer` (`detail=brief`) — add a follow-up comment or extra photo while open (Intercom, Linear, Uber Help).
  - `Actions` (`emphasis=normal`) — accept, counter-offer, or escalate ("Ask support to step in") (Airbnb, DoorDash).

### Screen 5: Triage / Agent — Incoming queue
- `header`:
  - `Header` (`emphasis=normal`, `detail=full`) — queue title with unread/open count.
- `summary`:
  - `Stats` (`arrange=strip`, `figures=short`, `emphasis=quiet`) — open triage count, SLA-at-risk count, and average wait time (Intercom, MaintainX).
  - `SlaPolicy` (`detail=brief`, `tone=warn`) — active response-time target banner (Intercom, MaintainX).
- `context`:
  - `FilterBar` (`detail=full`) — filter by priority, category, team, or assignee and sort by SLA/newest (Linear, MaintainX, Intercom).
  - `Segmented` (`emphasis=normal`) — quick switch between "Triage", "Waiting", and "All open" (Linear, Intercom).
- `collection`:
  - `RequestQueue` (`arrange=rows`, `detail=full`, `trail=badge`) — service queue rows with urgency, SLA indicator, and reporter info; MaintainX mobile screens emphasize clear priority tags and asset thumbnails on every row (MaintainX, Intercom).
  - `WorkQueueRow` (`arrange=rows`, `lead=icon`, `trail=badge`, `detail=brief`) — compact high-density triage rows for rapid keyboard/tap clearing, mirroring Linear Mobile's filtered inbox stream with minimal chrome (Linear, Refero).

### Screen 6: Triage / Agent & Resolver — Triage, route, and resolve
- `header`:
  - `Header` (`emphasis=normal`, `detail=full`) — report ID, title, and status pill.
- `facts`:
  - `KeyValue` (`labels=all`, `detail=full`) — anchored record metadata (trip/order/asset ID, reporter, created time, SLA deadline) (Linear, MaintainX, Uber Help).
  - `WorkOrder` (`detail=full`, `media=thumb`) — converted operational task with assignee, location, and due date (MaintainX).
- `highlight`:
  - `RequestTriage` (`detail=full`) — compare reported urgency vs. impact, set priority, route to team/assignee, or link as duplicate (Linear, MaintainX).
  - `RequestResolution` (`detail=full`, `media=thumb`) — record fix evidence, verification checks, or unable/duplicate reason (MaintainX, Airbnb).
- `related`:
  - `Gallery` (`arrange=strip`, `aspect=square`, `overflow=peek`) — reporter-supplied damage or defect photos (Airbnb, DoorDash, MaintainX).
  - `Checklist` (`lead=check`, `detail=full`) — technician safety or repair verification steps (MaintainX).
  - `CannedReplies` (`arrange=rows`, `detail=brief`) — quick policy or clarification macros for support agents (Intercom).
- `actions`:
  - `Actions` (`emphasis=hero`) — primary triage or resolution decisions ("Accept & route", "Mark duplicate", "Decline", "Complete work order") (Linear, MaintainX).

*(No `MISSING:` components identified: Core + `requests` pack cover all recurring bindable elements across the six referenced apps.)*

## Motion

- **Hand-off (report submitted -> queue arrival / receipt)**:
  - What apps do: After tapping Submit, the form collapses or cross-fades into a receipt card while the new ticket animates into the top of the reporter's activity list and the triage queue (Linear, Intercom, MaintainX). Linear-style web/mobile transitions highlighted on Godly favor fast, weightless modal scale-ins from the trigger anchor and instantaneous tab switching.
  - Existing signature: `record_arrive` for the new report entering the queue/activity list; `check_burst` for the immediate confirmation badge on the receipt.
- **Confirm (accept resolution / instant refund / work order closed)**:
  - What apps do: Instant credit or verified repair triggers a crisp stroke-drawn check animation and transitions the status pill to resolved (DoorDash, MaintainX, Airbnb). In mobile triage queues (60fps.design swipe-action patterns), swiping a row tracks 1:1 with subtle parallax on revealed action icons that scale up at the commit threshold, followed by a smooth vertical row collapse as neighboring items slide up.
  - Existing signature: `check_burst` on final confirmation; `card_swipe` when clearing/triaging items via swipe gestures; `ring_fill` when an SLA or response-window timer is visualized in the waiting state (`timer_spin` if actively counting down an imminent SLA breach).
- **Refusal (policy block, decline, or missing required field)**:
  - What apps do: Inline error banners slide in smoothly above the blocked action or highlight the missing field without jarring full-screen transitions; declining a ticket prompts a calm sheet for a reason (Linear, Airbnb, DoorDash).
  - Existing signature: `none` (use quiet inline state transition; no celebratory or playful motion on refusal).

## Copy patterns

- **Titles**:
  - Anchor step: "Which trip had an issue?", "Select an order", "Choose equipment or location"
  - Classify step: "What went wrong?", "Select affected items"
  - Describe step: "Tell us what happened", "Add details and photos"
  - Triage/Track: "Report #1042", "Incoming triage", "Resolution review"
- **Primary action labels**:
  - Reporter: "Continue", "Submit report", "Accept resolution", "Reopen issue", "Ask support to step in"
  - Triage/Agent: "Accept & route", "Convert to work order", "Mark as duplicate", "Decline with note"
  - Resolver: "Save resolution", "Send offer"
- **Empty lines**:
  - Reporter: "No open issues. Need help with a recent order or stay? Start a report below."
  - Triage/Agent: "Triage is clear. New incoming reports will appear here for review."
- **Waiting lines**:
  - Reporter: "Report received · Ref #1042. Our team usually responds within 24 hours."
  - Counterparty window: "Waiting on response · You can ask support to step in if there is no reply within 24 hours."
  - Triage/Agent: "Waiting on reporter for more details."

## Edge cases

- **Duplicate reports of the same incident**: Multiple reporters flag the same outage or broken fixture; triage must link duplicates to a canonical ticket while preserving each reporter's notification updates (Linear, Intercom).
- **Offline or poor-connectivity field reporting**: Frontline operators lose signal while attaching photos in basements or plants; apps queue the draft and media locally and sync with a visible pending badge once reconnected (MaintainX).
- **Unauthenticated / QR-code reporting**: A tenant, guest, or passerby without an account scans a QR code or uses a safety web form; flow must collect contact info and issue a trackable reference without forcing account creation (MaintainX Request Portal, Uber safety forms).
- **Safety or urgent escalation bypass**: High-severity safety incidents (accidents, hazards, urgent leaks) must bypass normal low-priority queues and surface immediate emergency instructions or direct phone/live-chat escalation (Uber Help, MaintainX).
- **Expired window or policy-ineligible claims**: Attempting to claim after the cutoff (e.g., 60 days post-checkout) or for an unsupported change must refuse clearly up front before the user spends time writing a long description and uploading photos (Airbnb).
- **Counter-offer / partial acceptance loop**: In marketplace disputes, neither party accepts the initial amount; the flow must preserve full evidence history across counter-offers and cleanly hand off to a neutral mediator when escalated (Airbnb).
- **Reopening after closure**: If a fix fails or a refund does not arrive, the reporter should be able to reopen the original reference with a reason rather than starting a disconnected duplicate ticket (MaintainX, Intercom).
