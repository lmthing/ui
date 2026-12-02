# Borrow and return

## Job and roles

A borrower reserves or collects a physical item, gets custody, and returns it. The lender may prepare an exact copy,
records the hand-out and due date, then checks the received items and condition. A lender with review permission can
decide whether to keep a damaged item out of circulation. The same person may both check in and review. A date is a
constraint on this loan, not the object of the job.

## References

| Shipped app | Public source | Observation |
| --- | --- | --- |
| myTurn | [Reserving items][my-reserve] | The member starts from an item, chooses dates, and reviews or adjusts the cart before sending it. |
| myTurn | [Managing reservations and building orders][my-prep] | Reservation panels show member, dates and items. Staff match the exact copy as they stage it, can tell the member it's ready, and check it out separately. |
| myTurn | [Loan lifecycle][my-life], [check-in and out prompts][my-prompt] | The staff cart shows the due date at hand-out and the selected items at check-in. Configured inspection and accessory prompts appear per item, but acknowledging them doesn't record condition. |
| Cheqroom | [Check-outs and check-ins][cq-loan] | A reservation can convert at pickup without a separate picking step when quick checkout is enabled. The open checkout tracks who has the equipment and when it's due. |
| Cheqroom | [Quick Check-in][cq-return] | Scan or choose units, group them by open loan, flag condition exceptions, and confirm only units received. Unexpected units cannot be checked in. |
| Turo | [Guest return][turo-return], [host hand-off][turo-host] | A host documents condition and confirms eligibility before giving access. A guest can follow drop-off instructions and submit condition photos without meeting the host. |
| Turo | [Host damage review][turo-damage] | Hosts compare pre- and post-trip evidence when reporting damage. Unsafe vehicles are barred from new bookings. |
| Apple HIG | [Feedback][hig] | Present a failure or completion as explicit feedback rather than relying on animation or a colour change. |

## Common flow by role

These are the synthesized phone screens, in role order. Screen contents are listed top to bottom; titles and CTA
labels are examples in our own words. The same loan reference follows the record across roles.

| Role and screen | Contents, top to bottom | Primary action and next screen | Evidence |
| --- | --- | --- | --- |
| Borrower · Browse | Available items; location and availability beside each name | Open an available item → Reserve | [myTurn][my-reserve], [Cheqroom][cq-loan] |
| Borrower · Reserve | Item, pickup place and window, due-back date | Reserve item → Reservation saved; not yet in custody | [myTurn][my-reserve] |
| Borrower · Reservation saved / Ready | Loan reference, current phase, when and where to collect | No required commit; the lender prepares, then confirms pickup separately | [myTurn][my-prep] |
| Borrower · On loan | Confirmed hand-out receipt, reference, where and when to return | Bring item back; if unmanned, open drop-off instructions → Document drop-off | [myTurn][my-life], [Turo][turo-return] |
| Borrower · Document drop-off / Drop-off sent | Reported drop-off location or evidence, loan facts, then receipt pending verification | Send drop-off details → Lender verifies the physical return | [Turo][turo-return] |
| Lender · Prepare | Item-specific preparation note; loan, borrower and pickup; exact item and accessories | Mark ready → Borrower sees pickup details, not a received loan | [myTurn][my-prep], [myTurn][my-prompt] |
| Lender · Hand out | Same reference and borrower, due date and outbound condition; exact copy and accessory IDs | Record hand-out → Borrower sees On loan | [myTurn][my-life], [Cheqroom][cq-loan], [Turo][turo-host] |
| Lender · Check in (all or part) | Open loan and borrower or reported drop-off; present and expected units | Inspect return; for a verified partial return, record received units and leave the rest owing | [Cheqroom][cq-return], [myTurn][my-life] |
| Lender · Condition | Last verified hand-out, including exact unit and baseline condition; clear choices for clean return or an exception | Log clean return → Return recorded; Record damage → Note the observation, check in and hold | [myTurn][my-prompt], [Cheqroom][cq-return] |
| Lender · Review damage | Same reference and exact unit; at-hand-out and at-return condition; checked-in status and current hold | Keep out for repair → Damage review recorded. Does not imply repaired, charged or restocked | [Turo][turo-damage], [Cheqroom][cq-return] |
| Borrower · Return proof | Verified receipt, same reference, what is still due or whether an item is under review | No further action on a complete return; a partial return stays open | [Cheqroom][cq-return], [myTurn][my-life], [Turo][turo-return] |

## States by role

The sources document the antecedents in the links; state copy and recovery below are our blueprint patterns.

| State | Borrower | Lender |
| --- | --- | --- |
| Empty | Nothing available for these dates; browse again rather than offering a phantom reservation ([myTurn limits][my-reserve]). | No matching preparation or open loan records; change the view or look up the reference ([myTurn filters][my-prep], [Cheqroom open loans][cq-loan]). |
| Waiting | Reserved but unissued, ready for pickup, or drop-off reported but not verified. Give the next actor or place ([myTurn][my-prep], [Turo][turo-return]). | Waiting for the borrower or a remaining unit; keep due date and outstanding units visible ([myTurn][my-life], [Cheqroom][cq-return]). |
| Error | Availability changed or send failed; show what was and wasn't saved and offer a safe retry ([myTurn availability][my-reserve], [Apple HIG][hig]). | Check-in failed or scanned unit is unmatched; keep the loan and draft condition, don't accept the item against another loan ([Cheqroom][cq-return], [Apple HIG][hig]). |
| Refusal | Item wasn't handed out; give the verified reason and don't show an active loan ([myTurn denial][my-prep], [Turo eligibility][turo-host]). | No custody transition for an unsafe hand-out or an unrelated unit on return; keep the last valid phase ([Turo][turo-host], [Cheqroom][cq-return]). |
| Success | Show what was lent or physically received, where to return it if still out, and any remaining items ([myTurn][my-life], [Cheqroom][cq-return]). | Confirm the units received separately from disposition. A damaged return is a closed custody event, not proof the item can be re-lent ([Cheqroom][cq-return], [Turo][turo-damage]). |

## Differences and why

| Classification | Difference and when it matters |
| --- | --- |
| SLOT · `collection` | Item rows in the browsing and equipment lists support scanning many similar items. A panel like myTurn's reservation panel works when one item has pickup context worth showing upfront. Same open-item action ([myTurn browse][my-reserve], [myTurn panels][my-prep], [Cheqroom][cq-loan]). |
| SLOT · `related` and `summary` | A loan's item rows keep physical units in view; put a per-item handling reminder above them rather than treating it as another inventory status. Staff can match by scan or manual selection; the visible verified match is the same ([myTurn][my-prep], [myTurn prompts][my-prompt], [Cheqroom][cq-return]). |
| SLOT · `facts` and `collection` | A short flag and observation suit routine inspection; comparisons require the baseline and return observations. Turo needs dated photos to support a claim, while Cheqroom can act on an item flag alone. Show image evidence only when it exists and the host supports collecting it ([Cheqroom][cq-return], [Turo][turo-damage]). |
| OPTION · `direct_handoff` | Skip advance preparation and ready notice when the lender can verify the item at pickup. Keep the hand-out event in both paths ([myTurn advance prep][my-prep], [Cheqroom quick checkout][cq-loan]). |
| OPTION · `partial_return` | Accept individually returnable units and leave the rest out. A single indivisible asset uses one check-in ([Cheqroom][cq-return], [Turo][turo-return]). |
| OPTION · `documented_drop_off` | Add a borrower-submitted drop-off record when the lender isn't present. Turo ends the guest's trip after checkout; this blueprint never treats a drop-off claim as lender-confirmed custody ([Turo][turo-return], [Cheqroom attended verification][cq-return]). |

Fees, renewals, insurance, approval as a separate job, and unsolicited notifications are not generalized by this preset.

### Custody-only variant

`custody_only` keeps reservation, preparation, hand-out, verified check-in and the damage hand-off,
but omits `review_damage` and `damage_reviewed`. A free job may decide fees. Reuse the existing custody
steps and all five state treatments; no new screen is needed. The received damage receipt closes custody,
not the hold, repair or financial decision ([Cheqroom][cq-return], [Turo][turo-damage]).
Direct handoff, documented drop-off and partial return keep their applicable steps.
The [played custody-only receipt](../evidence/borrow_return-custody_only-390.png) shows the same loan
reference and pending condition review without a review action (390 px, calm light, simulated records).

## Slot alternatives and shared axes

The allowed sets below are per alternative, not a Cartesian menu. The 13 axes are `emphasis`, `aspect`, `detail`, `media`,
`figures`, `labels`, `arrange`, `group`, `overflow`, `lead`, `trail`, `tone`, and `mark`. Only listed axis/value pairs are
offered; every other axis stays at the component default. No private variant names.

| Slot | Component / allowed values | Use when |
| --- | --- | --- |
| `header` | `Header` (default) | Name the current operation or item, not the app or a generic form ([myTurn][my-prep]). |
| `collection` | `List`: `arrange: rows`, `lead: none`, `trail: chevron`; or `Card`: `media: none`, `detail: full` | Use rows for comparable stock, a card for one record with useful context ([myTurn][my-reserve], [myTurn panels][my-prep], [Cheqroom][cq-loan]). |
| `collection` | `Field`: `detail: full` | Enter one location or damage observation. Use a photo input only when the host can supply it ([Cheqroom][cq-return], [Turo][turo-return]). |
| `related` | `List`: `arrange: rows`, `lead: none`, `trail: none` | Show expected or outstanding units on one loan. Nearest existing presentation for the proposed [LoanReconciliation](../components/LoanReconciliation.md) ([myTurn][my-prep], [Cheqroom][cq-return]). |
| `facts` / `summary` | `KeyValue`: `arrange: rows`; `HandoffReceipt`: `detail: full` | Use named facts before commit and a durable receipt for a stable reference and the actual custody phase ([myTurn][my-life], [Cheqroom][cq-loan]). |
| `actions` | `Button` (default); `Actions`: `arrange: rows` | One explicit commit; condition forks use two distinct, labelled actions ([myTurn][my-life], [Cheqroom][cq-return]). |
| `summary` / `context` | `Note`: `tone: neutral` or `warn` as appropriate; `Banner`: `tone: bad` | Explain the next inspection, verified hold/refusal or recoverable failure in text ([myTurn][my-prompt], [Turo][turo-damage], [Apple HIG][hig]). |
| `highlight` | `Card`: `media: none`, `detail: full`; `Empty` (default); `Success`: `detail: full` | Preview outbound condition on the specific unit without showing a receipt badge. Distinguish no matching records from a verified return; keep the evidence on the result ([myTurn][my-prep], [Turo][turo-damage], [Apple HIG][hig]). |

## Motion

Use `record_arrive` on the settled `HandoffReceipt` after verified hand-out and check-in (and a saved review
outcome). Reservation, drop-off pending verification, refusal and retry don't play a receipt cue. When reduced
motion is requested, show the same final receipt without travel. This is our feedback treatment, not a claim that a
reference uses this animation ([Apple HIG][hig]).

## Copy patterns

- Title: verb with item before action, then a specific state such as “Ready for pickup.”
- Button: name what will be recorded (“Record hand-out,” “Check in and hold”), not “Done.”
- Empty: say which scope has no matches and offer a legal exit. Waiting: say who acts next and what is not yet true.
- Receipt: same reference, exact state, one useful next fact. Don't imply that a flagged item is repaired, that a borrower caused the damage, or that a charge has been assessed.

## Edge cases

- Recheck availability at reservation and revalidate the exact unit at hand-out. Substitute only an eligible copy under local rules ([myTurn][my-prep]).
- Wrong or ambiguous return scan: don't commit it. Resolve the match, show what remains out, and don't double-count a repeated scan ([Cheqroom][cq-return]).
- Pickup outside the window: check the actual due date rather than silently extending the loan. Don't infer return or cancellation from an overdue clock ([myTurn][my-life]).
- If a return save fails, keep the same reference and condition draft. Retry against the current open loan so check-in isn't duplicated ([Cheqroom open-loan check-in][cq-loan], [Apple HIG][hig]).
- Keep the check-in receipt even if a condition review is pending. Don't make unsafe stock available or assign fault from a missing baseline ([Cheqroom][cq-return], [Turo][turo-damage]).

Covers jobs: Shelf `member/reserve_tool`, `volunteer/prepare_reservation`, `volunteer/hand_out_tool`, `volunteer/check_in_tool`, and post-return damage review.

[Played gallery flow at 390 px](../evidence/borrow_return-390.png) (calm light, simulated records).

[my-reserve]: https://support.myturn.com/hc/en-us/articles/212531058-Reserving-items
[my-prep]: https://support.myturn.com/hc/en-us/articles/205664728-Managing-Reservations-and-Building-Orders
[my-life]: https://support.myturn.com/hc/en-us/articles/49877827305997-Loan-Life-Cycle-From-Optional-Reservations-to-Returns
[my-prompt]: https://support.myturn.com/hc/en-us/articles/49457232165645-Admin-Check-In-and-Out-Reminders-Prompts
[cq-loan]: https://knowledge.cheqroom.com/helpcenter/how-to-create-and-manage-check-outs-and-check-ins
[cq-return]: https://knowledge.cheqroom.com/helpcenter/quick-check-in
[turo-return]: https://help.turo.com/en_us/returning-a-vehicle-and-checking-out-SymM4ExE9
[turo-host]: https://help.turo.com/en_us/how-to-check-in-a-guest-and-check-out-H1gsHEg4c
[turo-damage]: https://help.turo.com/en_us/how-to-report-damage-hosts-Bk7aIWhHi
[hig]: https://developer.apple.com/design/human-interface-guidelines/feedback
