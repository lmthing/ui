# U14 gallery evidence

Chromium, calm preset, light mode, 390 px viewport. The constrained examples use narrower slots inside that viewport, not a different phone width.

| Gallery entry                                  | Before                               | After                              |
| ---------------------------------------------- | ------------------------------------ | ---------------------------------- |
| Field, English and French                      | [Dates before](dates-before.png)     | [Dates after](dates-after.png)     |
| Button and Sheet, including a single long word | [Buttons before](buttons-before.png) | [Buttons after](buttons-after.png) |
| List status with a disclosure chevron          | [Status before](status-before.png)   | [Status after](status-after.png)   |

The baseline uses the original schemas and renderers. The timestamp in the date field was shown through the text path in the baseline because the old date schema rejected it. The action and status fixtures use catalog repair so that the before shots show the truncation that happened before rendering.

Regenerate the after shots from the worktree root with `U14_CAPTURE=after pnpm test:browser test/kit/field-dates-labels/layout.browser.test.ts`. The browser test also checks the timestamp edit against the controller, the action label’s bounds and alignment, and the status and title geometry.

APPROVED
