<!-- replay-literals: d d mcssssssds -->

## Purpose

Several things of the same kind, each one tappable.

## Pick

Browse the person's collection as named, tappable records, even if they will open only one. Supporting photos do not turn records into a photo gallery. Not browsing images themselves (Gallery), one already-chosen featured record (Card), named facts such as the room and water interval of one record (KeyValue), or jobs to tick off (Checklist).

## Writer

- Use null for all unrequested List and row axes. Data such as status, urgency or recency does not request a mark or tone. If asked to highlight, use mark "highlight" on at most one in three rows (none in a one- or two-row list).
- Use style "expand" with a body on every FAQ row. The water icon is "drop".
- Put a row's image in photo. Keep supplied references ("lib:<tag>" or "local:<n>"); a matching library image is also valid. When a generated image is requested, use {kind, subject}: kind is plant, pet, product, dish, item, place or avatar, and subject is a short plain noun phrase, not a visual prompt or URL. Otherwise leave photo null when no matching image is available. Never invent a local reference or personal photo.
- Rankings use style null (never expand), lead "number", trail "value", and each score in value. Only the person’s row gets me.
- For grouped headings use group "sections" and a section label on every row; keep rows in section order.
- For a two-row preview with See all, set overflow to "peek" and output every row in order, including hidden ones. Keep style and every other axis null unless separately requested.
- Names only is a row-content request: write title and leave all other row fields null. Keep detail null; "brief" hides existing metadata and is only for an explicit request to hide it.
- For a photo shelf or sideways rail of covers, set "style":"shelf" and put each available cover in its row's photo. Shelf already chooses the layout and displays the covers. Leave "arrange":null, "lead":null and "overflow":null, even for two covers. If tall or portrait covers are requested, set "aspect":"tall"; the crop changes aspect, not arrange. Progress is a fraction (0 to 1).
- Set "arrange":"grid" only when the request asks for ordinary rows or quick cards in multiple columns, not for a photo shelf. Leave "arrange":null for ordinary vertical rows; null already means rows, so do not write "arrange":"rows". For a grid alone, leave "style":null and "overflow":null. Only set unread or pinned on rows explicitly described that way.
- For ordinary record rows, use meta for the first distinguishing fact and fact for a second known fact, if useful. Put a short status or deadline in badge, not in the title or trail; for example meta "Living room", badge "Due today". Use a relevant icon or photo as above. Set goto only for a real row destination; only linked rows draw a chevron.
- Leave paging null. Set "arrows" only when the request asks for arrows on the previous and next page buttons, and "words" only to take arrows off them.
