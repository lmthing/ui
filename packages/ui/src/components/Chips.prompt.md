## Purpose

Narrow a list by toggling visible labels, or pick one value from a few choices.

## Pick

One row of short options to tap directly: toggle several filters independently or choose one value from a longer set. Prefer Segmented for a one-of-two or one-of-three choice. Not search with named filter pickers (FilterBar), switching views (Segmented), ticking off jobs (Checklist) or options that each need a sentence (Choice).

## Writer

- For text-only chips or a request to hide or turn off icons, set "lead":"none", not null. Keep the existing item icon references: lead controls whether they are drawn. Use lead:null for normal chips with no request to hide icons.
- Start with filter:null and view:null on every item. Keep that shape unless the brief or layout requests a binding and the target is present in the same screen. Do not invent ids, categories to bind, or empty view objects.
- For a category filter, only a sibling with c:"List" can be the target. Set filter to {"list":"list_id","field":"category"} using its actual id. Tag each List row with its category. Give every chip a view with panel:null, a nonempty empty message, and match equal to a row category. In filter style no selected chips means All; in choose style the All chip has match:null.
- To show named sibling panels instead, keep filter:null and give every item a view with the actual sibling id as panel, match:null and a nonempty empty message. An option intentionally showing no results can use panel:null.
