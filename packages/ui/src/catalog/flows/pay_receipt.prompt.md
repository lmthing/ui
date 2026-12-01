## Purpose

Review and authorize a payment, return durable proof of settlement, and let both sides revisit, share, or resolve the receipt.

## Pick

Use when one role pays or settles a charge, invoice, or transfer and receives a durable receipt while the payee tracks payment status.

## Avoid

Not reserving a time slot (book_slot), lending a physical item (borrow_return), requesting non-financial approval (request_approve), filing a general issue (report_issue), or setting repeating reminders (recurring_reminders).

## Writer

- Keep the same payment reference, counterparty, currency, and masked funding method (network and last four digits only) across review, confirmation, receipt detail, and the payee ledger.
- Prevent duplicate charges while authorizing, and distinguish an uncertain network timeout (check status before retrying) from a declined method (keep the payer on review to switch methods) and a pending settlement hold (final amount may update).
- Separate immediate post-payment confirmation from archival receipt details: show settled proof after capture, and preserve the original transaction on refunds or disputes with the refunded amount and destination.
- Show itemized line items for commercial purchases or a flat summary for peer-to-peer transfers; include tipping, memo and visibility, or receipt delivery steps only when the app's flow options call for them.
