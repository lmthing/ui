# Check in and wait your turn

## Job and roles

Check in for a service happening now, know whether the arrival was accepted and what to do while waiting, then act when called. The completion proof is service finished on the same ticket, not a successful arrival or notification. The `visitor` owns their own ticket; `reception` verifies and admits an arrival when required; the `attendant` calls the visitor and closes the ticket after service. One staff member can fill both staff roles, but their actions remain distinct.

## References

| Source | Public observation |
| --- | --- |
| [Yelp Waitlist product updates](https://business.yelp.com/restaurants/products/new-yelp-for-restaurants-products-features/) | A waiting party can report arrival at a kiosk. Diners can see both their current position and the estimated wait on the phone without asking the host. Staff can remove no-shows from the live queue. |
| [Yelp Guest Manager listing](https://apps.apple.com/us/app/yelp-guest-manager/id404226510) | Staff find individual parties and their status in the waitlist, can add walk-ins already marked arrived, and have separate controls to change status and seat a party. |
| [Solv contactless check-in](https://www.solvhealth.com/for-providers/blog/solv-goes-contactless) | The patient reports arrival from a phone and can see an estimated wait. Staff can message them when a room is ready, so they can wait somewhere other than the desk. |
| [Solv clinic case study](https://www.solvhealth.com/for-providers/case-studies/mederi-urgent-care-faster-check-in-athena) | Registration can happen before staff call the patient. The queue can change as patients become ready and staff account for more urgent visits. |
| [QLess listing](https://apps.apple.com/us/app/qless/id1033286225) | A visitor finds a participating business and joins its virtual line, then sees position and forecast. The forecast can change; visitors can move back when they need more time, and receive a notification when they reach the front. |
| [Eventbrite Organizer help](https://www.eventbrite.com/help/en-us/articles/741083/) | Staff check the ticket against the right event or time, by scanning or looking up the attendee. An already-used ticket is flagged rather than admitted again. |
| [Mindbody self check-in help](https://support.mindbodyonline.com/s/article/203259053-Self-sign-in?language=en_US) | A business can let eligible clients confirm arrival themselves and configure when to allow self check-in. |
| [ClassPass arrival policy help](https://help.classpass.com/hc/en-us/articles/204373989-Can-I-arrive-late-to-class) | Studios publish their own arrival instructions and may refuse late entry even with a valid reservation. |
| [United Airlines check-in rules](https://www.united.com/en/us/fly/travel/airport/airport-process.html) | Online check-in has an opening window and eligibility rules; certain reservations require speaking to an airport representative. |
| [Apple HIG on progress indicators](https://developer.apple.com/design/human-interface-guidelines/progress-indicators.md) | A determinate indicator shows measurable advancement. A live service queue isn't a measurable percentage of the way to service. |

The admission references extend the [check-in research](check_in.md). They inform entry to this queue, not whether someone is waiting, has been called, or has finished service.

## Common flow per role

These are synthesized screen orders, not walkthroughs behind a login. Public sources establish the job, handoffs and data. The proposed placement, confirmation and completion screens are our design.

| Role | Screen | Top to bottom | Primary action → next | Source |
| --- | --- | --- | --- | --- |
| Visitor | Check in | Service, ticket if assigned, check-in point, arrival control | **Check in** → arrival receipt. For direct admission, **Join queue** → waiting with an active ticket. | [Solv](https://www.solvhealth.com/for-providers/blog/solv-goes-contactless), [QLess](https://apps.apple.com/us/app/qless/id1033286225) |
| Visitor | Arrival sent | Pending title, same ticket, receiving desk, no place yet | None → waiting once reception admits the visitor. If submission is uncertain, look up the same ticket and offer a retry only if no arrival was recorded. | [Yelp kiosk and guest arrival](https://business.yelp.com/restaurants/products/new-yelp-for-restaurants-products-features/), [Eventbrite ticket verification](https://www.eventbrite.com/help/en-us/articles/741083/) |
| Visitor | Waiting | Active state and where to wait, estimate or plain status, ticket | None → called on staff's signal; optional **Need more time** → review the effect and keep or move back under the same ticket. | [Yelp live status](https://business.yelp.com/restaurants/products/new-yelp-for-restaurants-products-features/), [QLess](https://apps.apple.com/us/app/qless/id1033286225) |
| Visitor | Called, then complete | On call: destination, action in the real world, ticket. On completion: outcome and the same reference. | Go to the named place → attendant ends service → durable completion. | [Solv room-ready message](https://www.solvhealth.com/for-providers/blog/solv-goes-contactless), [Yelp status and seating actions](https://apps.apple.com/us/app/yelp-guest-manager/id404226510) |
| Reception | Arrivals | Scoped heading, arrivals with ticket, service and readiness | Open one arrival → review. | [Yelp staff listing](https://apps.apple.com/us/app/yelp-guest-manager/id404226510), [Solv staff case study](https://www.solvhealth.com/for-providers/case-studies/mederi-urgent-care-faster-check-in-athena) |
| Reception | Confirm arrival | Ticket, service, check-in point, confirm action | Match the current record and scope; **Confirm arrival** → ticket is available for the attendant and visitor sees waiting. | [Yelp staff listing](https://apps.apple.com/us/app/yelp-guest-manager/id404226510), [Eventbrite Organizer](https://www.eventbrite.com/help/en-us/articles/741083/) |
| Attendant | Ready to call | Scoped heading, ready tickets with their state | Open a ready ticket → review where to send the visitor. | [Solv staff case study](https://www.solvhealth.com/for-providers/case-studies/mederi-urgent-care-faster-check-in-athena), [Yelp staff listing](https://apps.apple.com/us/app/yelp-guest-manager/id404226510) |
| Attendant | Call and finish | Ticket, service, destination and call action; after calling, ticket, destination and completion action | **Call visitor** → visitor gets directions; **Mark complete** only after service → ticket exits active queue. | [Solv contactless check-in](https://www.solvhealth.com/for-providers/blog/solv-goes-contactless), [Yelp status and seating actions](https://apps.apple.com/us/app/yelp-guest-manager/id404226510) |

## States by role

The recovery and refusal wording below is proposed, not a claim about how the source apps draw these states. The shared blueprint states show the visitor example; staff bind the same state patterns to their scoped collection and permissions.

| Role | Empty | Waiting | Error | Refusal | Success |
| --- | --- | --- | --- | --- | --- |
| Visitor | No active check-in; offer to review check-in if open. | Before admission, show the sent receipt with no place claimed. After admission, show where to wait, approximate wait if known, and what changes on call. | Retain the ticket and check the latest status before offering another submission. | Show why check-in was not accepted and where to get help; no queue position. | Name the finished service and show the same ticket; called is not complete. |
| Reception | No arrivals awaiting confirmation for this service or location. | Keep the selected arrival visible while confirmation is pending; don't mark it ready until accepted. | Refresh the same record before attempting confirmation again. | Explain why this arrival can't be admitted; don't put it in the ready list or invite a blind retry. | The ticket has moved from arrivals to the service queue. |
| Attendant | No eligible tickets ready to call; distinguish this from unseen arrivals. | Keep the called ticket and destination visible while the visitor makes their way to service. | Check the latest ticket state after an uncertain call or completion; don't blindly call again. | Explain that a ticket was withdrawn or is no longer eligible; return to the current queue. | Record the finished service and remove the ticket from the active queue. |

## Where apps differ and why

| Difference | Classification and rationale |
| --- | --- |
| A prominent estimate/position versus a sentence with wait instructions | **SLOT `summary`**. [Yelp](https://business.yelp.com/restaurants/products/new-yelp-for-restaurants-products-features/) and [QLess](https://apps.apple.com/us/app/qless/id1033286225) can publish position as well as time. For a readiness-dependent queue such as [Solv](https://www.solvhealth.com/for-providers/case-studies/mederi-urgent-care-faster-check-in-athena), prefer plain status if the only stable fact is where to wait. |
| Staff scan the list versus needing one ticket's details in context | **SLOT `collection`**. [Yelp](https://apps.apple.com/us/app/yelp-guest-manager/id404226510) gives staff party information and list actions, [Eventbrite](https://www.eventbrite.com/help/en-us/articles/741083/) supports manual verification against a scoped list, and [Solv](https://www.solvhealth.com/for-providers/case-studies/mederi-urgent-care-faster-check-in-athena) calls based on readiness. Use rows for throughput and a detail card for a single focus ticket. Keep the review action visible rather than requiring a swipe or a scan. |
| An arrival handed to staff versus direct admission | **OPTION `self_check_in`**. [Yelp's arrival kiosk](https://business.yelp.com/restaurants/products/new-yelp-for-restaurants-products-features/) tells a host that a party is present; [Eventbrite](https://www.eventbrite.com/help/en-us/articles/741083/) verifies through staff. [Mindbody](https://support.mindbodyonline.com/s/article/203259053-Self-sign-in?language=en_US) can let an eligible visitor self check in, and [QLess](https://apps.apple.com/us/app/qless/id1033286225) lets a visitor join a virtual line directly. Use direct admission only when the visitor is verified and the admission window is open. |
| Persistent policy explanation versus an immediate admission block | **SLOT `context`**. [ClassPass](https://help.classpass.com/hc/en-us/articles/204373989-Can-I-arrive-late-to-class) publishes site-specific instructions; [United](https://www.united.com/en/us/fly/travel/airport/airport-process.html) directs some travelers to staff; [Eventbrite](https://www.eventbrite.com/help/en-us/articles/741083/) reports a failed verification immediately. Use a plain note for a durable reason, or a warning banner when the next move is to get staffed help right now. Neither grants a queue place. |
| Wait until called versus asking to move back | **OPTION `defer_turn`**. [QLess](https://apps.apple.com/us/app/qless/id1033286225) lets visitors make more time without entering as a new ticket. Only offer this if the queue can accept the change and return a new status. |

Pass issuance, camera-first verification, party passes, and check-in/check-out scanner modes are admission tools, not variants of waiting for a service turn. A timed admission window is an eligibility condition for the existing direct-admission option, not a countdown while queued. Do not choose this preset for pass-only admission.

## Slot alternatives

The table names only the supported values used on the shared axes. Axes not listed keep component defaults.

| Slot | Catalog components and allowed variants | Eligibility |
| --- | --- | --- |
| `header` | `Header` (default or `detail: full` for waiting) | Name the service job or status; put the immediate waiting instruction in the subtitle where it is visible before scrolling. |
| `summary` | `Stats` (`arrange: grid, rows`), `Note` (`tone: neutral`, `media: none`), `HandoffReceipt` (`detail: full`), `Banner` (`tone: good`) | Numbers only for settled current estimates or ranks; a note for ranges or instructions without a number; a receipt for pending arrival; a banner only for an actual call with a destination. |
| `collection` | `List` (`arrange: rows`, `lead: none`, `trail: chevron`), `Card` (`media: none`, `detail: full`) | Scan multiple tickets in rows; spotlight a single actionable ticket if its context matters. |
| `facts` | `KeyValue` (`arrange: rows`), `HandoffReceipt` (`detail: full`) | Short record facts before a decision; a durable reference and role handoff after acknowledgement. |
| `highlight` | `Empty` (default), `Success` (`detail: full`) | Show the reason for no queue record, or a settled service outcome, never just a sent arrival. |
| `actions` | `Button` (default), `Actions` (`arrange: grid`) | One next action or the explicit keep/move-back choice. |
| `context` | `Note` (default or `tone: neutral`), `Banner` (`tone: warn, bad`) | Instructions or a durable refusal reason; warn for a blocked arrival that needs staffed help, use bad for a failed operation with recovery. |

No new component is needed. Yelp and QLess both expose current position and forecast, but those fit `Stats` plus text and the `HandoffReceipt`. Keep live phone notifications and lock-screen presentation as host capabilities, not a catalog component. A wait estimate doesn't qualify as `Progress`.

## Motion

Use `record_arrive` when admission is acknowledged, the attendant's call is received, and completion is confirmed. Keep the same reference in all three frames. An unacknowledged arrival, an estimate changing, and a move-back review do not earn the cue. Leave the same receipt and directions visible with reduced motion; navigating back from a move-back review does not change the ticket.

## Copy patterns

- Before admission: “Arrival sent” and “You don't have a place in line yet.”
- Active queue: “Waiting for your turn”, “About {minutes} min” if supplied, and “{location} · We'll show where to go.” Don't imply a fixed time or rank.
- Call: “It's your turn” and “Go to {destination}.” Don't assume the visitor saw a push notification.
- Refusal or error: identify the retained ticket, explain whether there is still a place in line, and give one safe next step.
- Completion: “Service complete”, the service and same reference, and whether any action is needed.

## Edge cases

- In uncertain network state, look up the submitted visit or ticket before offering a second submission. Two taps, reload or two staff devices must not create duplicate arrivals, calls or completions.
- A queue can reorder because of readiness, urgency or staffing ([Solv](https://www.solvhealth.com/for-providers/case-studies/mederi-urgent-care-faster-check-in-athena), [QLess](https://apps.apple.com/us/app/qless/id1033286225)). Don't compute rank from check-in time. If stale, identify the last known status; if the estimate is missing, leave it out.
- A call can be missed; the durable status still shows the latest authorized destination. If a ticket has expired or been removed, explain the current outcome rather than silently rejoining it ([Yelp waitlist updates](https://business.yelp.com/restaurants/products/new-yelp-for-restaurants-products-features/)).
- Keep each visitor's own ticket private; public status should not expose other visitors' names or reasons for service. Use text in addition to color or motion.

Covers jobs: Clinic `patient/check_in`, `patient/view_status`, `reception/confirm_arrival`, `nurse/call_and_complete`.
