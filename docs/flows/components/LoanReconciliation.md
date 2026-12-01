# LoanReconciliation · proposal · inventory pack

**Pick:** Match multiple physical units against the expected contents of an active loan or preparation order before committing custody.

[myTurn Build Order][myturn] moves each matched copy from expected to gathered, supports an eligible substitute, and
keeps outstanding items visible. [Cheqroom Quick Check-in][cheqroom] groups verified units by active checkout,
separates unexpected scans and asks the operator to resolve ambiguous ones before accepting them.

Core `List` can show settled rows and `Camera[scan]` can read an ID, but shared axes don't describe how one scan resolves
against competing loans, how a replacement changes one expected unit, or how to keep a committed unit separate from
one merely matched in the current batch. Inventory pack, not core: the component depends on exact unit IDs and
authorized custody operations. Not a general scanner, a checklist, a stock count, or an inspection form. Until it
exists, the Borrow and return blueprint uses `List` to show expected and outstanding units without simulating scans.

| Slot | Bindable fields |
| --- | --- |
| Record context | Stable order or loan ID, public reference, direction (`prepare` or `return`), current revision, authorized operations |
| Expected units | Stable line ID, item title, expected unit ID or eligible substitute IDs, parent kit if any, outstanding or already-committed status |
| Batch results | Stable event ID, scanned or manually entered match key, resolved unit ID or eligible line IDs, current match state (`verified`, `ambiguous`, `unexpected`, `duplicate`), optional condition flag |
| Actions | Resolve ambiguity against an eligible line; remove a candidate; confirm the verified units. Offer partial commit only if allowed, with an explicit count of units staying open. |

Settled input is an authorized, current order or open loan and its pre-existing outstanding rows. Matching outcomes
come from the host; do not infer an eligible substitute or acceptance from the scanner alone. The host deduplicates
events, validates the revision at commit, and supplies the settled receipt. Don't offer this for one indivisible item,
unsigned pickup, unknown loan identity, missing unit keys, or read-only access. Use ordinary facts and manual review instead.

States: empty batch with manual entry; matching pending; verified match; ambiguous match with choices; unexpected or
duplicate with no extra accepted unit; stale order or failed commit with batch retained; partial success with explicit
outstanding list; complete success with a single receipt. Reuse `record_arrive` only on the adjacent `HandoffReceipt`
after commit, not per scan. Announce the result and remaining count without moving focus; match manually with labelled
keyboard/screen-reader controls, with no colour-only distinctions or timeout on ambiguity.

[myturn]: https://support.myturn.com/hc/en-us/articles/205664728-Managing-Reservations-and-Building-Orders#build-an-order-prepare-the-reservation
[cheqroom]: https://knowledge.cheqroom.com/helpcenter/quick-check-in
