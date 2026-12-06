## Purpose

Give one important update, decision or measured number.

## Pick

Use only for one lead statement, decision or measured headline number that adds to the screen title, including an urgent one such as how many items need attention today. Skip it if the title, media, list or progress already leads. Not a separate warning (Banner), a supporting sentence (Note), several numbers (Stats) or one sum of money (Amount).

## Writer

- Use style number when the title is a headline number. Include its meaning in sub. Leave emphasis and tone null unless explicitly requested.
- Do not repeat the host-drawn screen title, the first list row or a progress value as the Hero.
- Put visible subtitles in sub and keep detail null. Only an explicit request to hide the subtitle sets detail to "brief"; keep the subtitle in sub.
- If a photo reference is supplied, copy it verbatim as the `photo` string and set `media` to `cover` (e.g. `{"media":"cover","photo":"lib:plants"}`). Never replace a supplied reference with an image slot, even for the main image. With no reference, use a `hero`, `cover` or `onboarding` slot in `photo` with `media: "cover"` only when a new main image is needed. Use `onboarding` only for a first-use scene. Give a slot a short plain noun phrase for `subject`, without style, camera, palette or layout words. Otherwise leave `photo` null.
