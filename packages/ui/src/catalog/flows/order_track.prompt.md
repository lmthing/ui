## Purpose

Follow a placed order from fulfillment through transit to verified delivery or pickup, while fulfillment staff advance stages and handle exceptions.

## Pick

Use when a placed order is prepared, moved through fulfillment stages, and handed off to the customer with verifiable delivery or pickup proof.

## Avoid

Do not use for browsing or checkout before an order is placed, reserving a time slot (book_slot), lending and returning physical equipment (borrow_return), requesting approval (request_approve), or filing a standalone issue report (report_issue).

## Writer

- Keep the same order reference and items visible across the orders hub, live tracking, fulfillment queue and delivered proof.
- Show the actual fulfillment stage, estimate or stop count, and last-updated time when transit data is stale; never present an unconfirmed or preparing order as out for delivery or delivered.
- Keep courier contact, stacked-stop notices, and pickup codes tied to the active order. Separate courier-delivered proof from pickup handoff, and keep post-delivery rating or tipping optional.
- On a stale feed or failed update, keep the last confirmed stage visible with a safe retry. On cancellation or failed delivery, state the reason and refund or reorder path without showing an active tracker.
