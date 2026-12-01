# Patterns and flows

A preset pairs protocol behavior with a catalog screen blueprint. An archetype is a screen layout, not a journey. Gallery playback is a mock, not a transaction. Use a preset only if its intent and outcome match; distinguish waiting for a person from loading data or receiving a submission.

## Shipped blueprints

| Job and blueprint         | Review these facts along the way                                                                                                                    |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Booking · `book_slot`     | Show the local time and service at selection and review, and the reference at confirmation. Keep the old booking until a reschedule settles.         |
| Approvals · `request_approve` | Show the draft, waiting receipt and settled decision on the same request. An approver needs the relevant facts and a real decline path.          |
| Issue and resolution · `report_issue` | Keep the reference, evidence, resolver and resolution tied together. “Reported” is not “Resolved.”                                     |

## Other composition patterns

| Pattern             | What to verify                                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Search and filter   | Zero matches retains the query and chips; clearing restores results; Back restores prior scroll and scope.          |
| Messaging           | Separate a draft, send acknowledgement, incoming reply, failure and an unavailable thread.                         |
| Settings or profile | Keep identity or the original value through edit, save and reopen. Cover unsaved Back and failed save.              |
| Checkout            | Preserve item counts and totals from review through order tracking. Do not double-charge on retry.                  |
| Custody transfer    | Keep the same reference on both sides; sent, received and declined are distinct.                                   |
## What to verify on every flow

1. Give the first screen a credible working object, a visible job and one next action. Put the date, amount or decision before prose. Label Inspect separately from Play; an example of a control is not a live transaction.
2. Carry the same sample reference and key facts through review, commit and receipt. On handoff, evaluate each role separately on the same record. Only an acknowledged result advances to confirmed. Approval sits with the approver, not the requested action; no success on a missing receiving path.
3. Exercise empty, waiting, rejected, retry, Back/no commit and success where meaningful. Keep the draft on recoverable errors; after wait/relaunch show latest known state, not a new duplicate. For irreversible actions provide a specific review; for safe reversible changes offer Undo.
4. Read the return path at 390 light: don't lose the selected role, scroll, query or focus. Keep navigation and the stage player from covering the task CTA. Show the minimum changed region from first to final frame. Copy names the object acted on, not an internal step id.
5. Re-check UI, host and orchestration separately. A clipping or parity bug is a kit finding; an absent journey, wrong generated status or unimplemented transport belongs to the harness/app that owns it.

References: [Apple journeys and resilience](apple/patterns-journeys.md), [Material flows](google/patterns-and-flows.md), [craft flow studies](craft/README.md#real-app-flows), and the [blueprint catalog](../../packages/ui/src/catalog/flows/index.ts).
