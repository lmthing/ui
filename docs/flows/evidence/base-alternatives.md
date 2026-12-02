# Blueprint base alternatives

APPROVED

## Basis

H20 round 2 supplied 64 gaps. This update covers 46 of them: 42 facts, one booking result and three history collections. U24 adds five covered facts slots and two technician-choice slots. Existing alternatives are retained; added slots have 1–4 members. Intent controls remain constructed by code, not carry requirements.

- Facts: KeyValue, arrange.rows, ordinary named text pairs. Research: request_approve (Jira submitted facts), book_slot (Cal.com held booking details), report_issue (MaintainX metadata), manage_collection (Notion properties), recurring_reminders (Todoist/Apple reminder facts), borrow_return (myTurn/Cheqroom loan records), order_track (DoorDash/Shop references), invite_accept (Notion permissions), check_in_queue (Solv ticket details), send_update (Rover/Jobber context), pay_receipt (Stripe/Cash App transaction facts), assign_work_order (MaintainX asset and owner facts). Each family record is in ../research/<id>.md.
- Booking result: Success, detail.full, outcome title plus readable proof, based on Fresha and Cal.com confirmation receipts.
- History collection: List, arrange.rows, lead.none, trail.chevron, detail.full. Huckleberry and Strava provide reopenable entry records. Dates and icons are optional, and singleton rows retain root presses. Existing related-history alternatives remain.
- Technician choices: List, arrange.rows, lead.none, trail.none, detail.full; selected rows and the current owner are labelled before a separate commit. MaintainX, UpKeep and Linear have assignable team directories; this maps the researched People-style picker to the available core List without requiring avatars or workload metadata.
- Singleton-capable choices (U30): `manage_collection.steps.filter.collection` and `recurring_reminders.steps.repeat.collection` now offer List, arrange.rows, detail.full, lead.none, trail.none. Use selectable rows for one to many items or long labels, with one Selected badge and a separate apply action. Notion's single-select property menus and Todoist/Apple Reminders' repeat menus support the treatment; the singleton case is our adaptation. Chips and Choice stay available for short sets, subject to their unchanged 2–6 and 2–5 schema bounds. List keeps its unchanged 1–6 row bound. No protocol or component schema changes.

## Unsupported gaps retained

No researched base is invented for these slots:

- `order_track.steps.cancel_reason.choices`: Research supports fixed selection/scalar controls here, not arbitrary queried records with per-row root presses.
- `order_track.steps.rate_and_tip.choices`: Research supports fixed selection/scalar controls here, not arbitrary queried records with per-row root presses.
- `invite_accept.steps.compose.choices`: Research supports fixed selection/scalar controls here, not arbitrary queried records with per-row root presses.
- `invite_accept.steps.choose_role.choices`: Research supports fixed selection/scalar controls here, not arbitrary queried records with per-row root presses.
- `invite_accept.steps.choose_scope.choices`: Research supports fixed selection/scalar controls here, not arbitrary queried records with per-row root presses.
- `invite_accept.steps.verify_identity.choices`: Research supports fixed selection/scalar controls here, not arbitrary queried records with per-row root presses.
- `invite_accept.steps.quick_setup.choices`: Research supports fixed selection/scalar controls here, not arbitrary queried records with per-row root presses.
- `log_entry.steps.saved.result`: Research specifies header plus nearby Note/Stats, not a separate Success/Card result carrier.
- `log_entry.steps.corrected.result`: Research specifies header plus nearby Note/Stats, not a separate Success/Card result carrier.
- `log_entry.states.success.result`: Research specifies header plus nearby Note/Stats, not a separate Success/Card result carrier.
- `send_update.steps.access_closed.facts`: Access denial explicitly suppresses private record facts.
- `pay_receipt.steps.select_tip.choices`: Research supports fixed selection/scalar controls here, not arbitrary queried records with per-row root presses.
- `pay_receipt.steps.delivery_choice.choices`: Research supports fixed selection/scalar controls here, not arbitrary queried records with per-row root presses.
- `find_and_filter.steps.filter_sheet.choices`: Research supports fixed selection/scalar controls here, not arbitrary queried records with per-row root presses.
- `find_and_filter.steps.rule_builder.choices`: Research supports fixed selection/scalar controls here, not arbitrary queried records with per-row root presses.
- `find_and_filter.steps.save_view.choices`: Research supports fixed selection/scalar controls here, not arbitrary queried records with per-row root presses.
- `assign_work_order.steps.triage.choices`: fixed priority settings are not a queried record directory.
- `assign_work_order.steps.procedure.choices`: required check-off controls are not row-press records.
- `assign_work_order.steps.check_in.choices`: checked-in/out is a fixed state choice, not queried records.

## Validation

Catalog regression cases exercise ordinary text without dates, media, status or handoff fields; row carriers are checked with a single record and preserved root press. Gallery fixtures use their own retained records. Screenshots use calm/light at 390px.

U30 adds playable “One matching room” and “One available repeat” samples in the gallery's Sample path menu, plus matching one-item frames in the FlowBlueprints look gallery. Multi-row selection is exclusive and persists across List/Choice/Chips layout changes; a row press does not apply the collection filter or leave repeat setup. The singleton samples use List without padding the query with fake options.

| 390 px, calm/light | Multiple options                                                  | One item                                                                   |
| ------------------ | ----------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Collection filter  | [Selectable room rows](manage_collection-filter-list-390.png)     | [One matching room, with Back](manage_collection-filter-singleton-390.png) |
| Repeat selection   | [Selectable repeat rows](recurring_reminders-repeat-list-390.png) | [One available repeat](recurring_reminders-repeat-singleton-390.png)       |
