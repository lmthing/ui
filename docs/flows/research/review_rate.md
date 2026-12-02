# Review & Rate (review_rate)

Job: Collect structured feedback and ratings after a completed stay, ride, purchase, or visit, and let the reviewed party or community inspect and respond to it. Roles: Reviewer (guest, rider, buyer, visitor), Subject (host, driver, merchant, place owner), Moderator/System (policy enforcement and blind-window release).

## References

| App | Platform | Source URL | What we looked at |
| --- | --- | --- | --- |
| Airbnb | iOS, Android, Web | https://www.airbnb.com/help/article/13 | Post-stay double-blind review flow, 14-day submission window, 6 subcategory star ratings, public review vs. private note, and immediate public host responses. |
| Uber | iOS, Android | https://www.uber.com/gr/en/drive/basics/how-ratings-work/ | Post-ride two-way anonymous 1–5 star rating, conditional branching (compliment badges on 5 stars vs. issue checklist on 1–4 stars), optional tipping, and rolling 500-trip average with out-of-control rating protection. |
| Google Maps | iOS, Android, Web | https://support.google.com/maps/answer/6230175?hl=en&co=GENIE.Platform%3DDesktop | Public place rating and review composer, optional photo/video attachment, structured attribute prompts (atmosphere, accessibility, payment), edit/delete management, and policy moderation. |
| Amazon | iOS, Android, Web | https://www.aboutamazon.com/news/retail/amazon-customer-reviews-star-ratings | Order-linked product review flow, overall star score plus feature-level ratings, headline and written body, photo/video upload, 24–48h moderation queue, and community guidelines. |
| Airbnb & Uber (App Store) | iOS | https://apps.apple.com/us/app/airbnb/id401626263 / https://apps.apple.com/us/app/uber/id368677368 | Shipped post-stay multi-step rating wizards and post-trip bottom-sheet rating, compliment/issue tags, and tip prompts. |
| Google Maps & Amazon Shopping (App Store) | iOS | https://apps.apple.com/us/app/google-maps/id585027354 / https://apps.apple.com/us/app/amazon-shopping/id297606951 | Shipped single-sheet place/product rating composers, photo attachments, and structured attribute prompts. |
| Refero & Mobbin | iOS / Web | https://refero.design/ / https://mobbin.com/apps | Real-world Reviews & Rating patterns and step-by-step Airbnb/Uber post-completion flows. |
| 60fps.design & Layers | iOS / Web | https://60fps.design / https://layers.to | Star-selection spring-physics fills, conditional tag slide-ups, and post-submit modal dismissal animations. |

## Common flow

### Role: Reviewer (guest, rider, buyer, visitor)

1. **Prompt / Entry screen**
   - Shows top to bottom: context header naming the completed item (stay, trip, order, or place), a compact summary card of what is being reviewed (photo/thumbnail, title, date, counterpart avatar), a deadline or eligibility notice when time-bounded (e.g., 14 days remaining on Airbnb), and an immediate 1–5 star rating control.
   - Primary action: Tap a star rating (often advances automatically or unlocks the rest of the form) or tap "Start review".
   - Next: Advances to the rating and detail screen (or expands the single-page composer in-place on Google Maps / Amazon).
2. **Overall rating & structured tags / sub-ratings**
   - Shows top to bottom: step progress indicator (multi-step flows like Airbnb) or compact subject recap, interactive 1–5 star overall rating, conditional follow-up tags (compliment chips for high ratings, issue chips/checklist for low ratings on Uber; attribute prompts on Google Maps) or subcategory star scales (Cleanliness, Accuracy, Check-in, Communication, Location, Value on Airbnb; feature ratings on Amazon).
   - Primary action: "Continue" (multi-step) or "Next".
   - Next: Moves to written commentary and media upload (or submits directly if Uber-style quick rating).
3. **Written review, media & private feedback**
   - Shows top to bottom: prompt header, multi-line public review composer with character limit/guidance, optional headline field (Amazon), optional photo/video capture or gallery picker (Google Maps, Amazon), optional separate private-note composer visible only to the subject (Airbnb), and optional tip selector when bundled with service completion (Uber).
   - Primary action: "Submit review" / "Post".
   - Next: Runs policy/validation check, persists the submission, and shows the confirmation or blind-hold receipt.
4. **Confirmation / Blind-hold screen**
   - Shows top to bottom: confirmation emblem and message explaining publication status (immediate publish on Google Maps, 24–48h moderation hold on Amazon, or double-blind hold until the counterpart submits or the 14-day window closes on Airbnb), plus a summary receipt or link to view/edit contributions.
   - Primary action: "Done" (or "Review another item" when a queue of unreviewed orders exists).
   - Next: Returns to the home/orders/trips screen or opens the next pending review.

### Role: Subject (host, driver, merchant, place owner)

1. **Pending / Received review inbox**
   - Shows top to bottom: header with aggregate rating summary (average score, total count, rating distribution histogram), status banner for pending blind reviews ("Leave your review to see theirs" on Airbnb) or protected-rating notices (Uber), and a list of published reviews with filter/sort controls.
   - Primary action: "Write your review" (if double-blind window is open) or "Reply" on a published review.
   - Next: Opens either the reciprocal reviewer flow (same steps as above) or the public reply screen.
2. **Public reply composer**
   - Shows top to bottom: header, the original public review card (author, date, star score, text, photos) plus any private note clearly marked confidential, a multi-line public reply composer, and a brief policy reminder that replies publish immediately.
   - Primary action: "Post reply".
   - Next: Publishes the reply under the original review immediately and returns to the review detail view with a confirmation toast.

## States

- **Empty**
  - Reviewer: No eligible completed items left to review — shows a calm empty state explaining that completed trips/orders/stays will appear here once ready to rate, with a secondary action to browse past contributions.
  - Subject: No reviews received yet — shows baseline status (e.g., new listing/driver placeholder) and explains how many reviews are needed before a public average appears.
- **Waiting**
  - Reviewer: Submitting text/photos shows inline button progress and disabled inputs; post-submission moderation (Amazon 24–48h) or double-blind lock (Airbnb up to 14 days) displays a waiting receipt with the exact release condition or countdown.
  - Subject: Waiting for the counterpart during a double-blind window shows a countdown banner explaining that the other party's review unlocks once both submit or the deadline passes.
- **Error**
  - Reviewer: Photo upload failure (file too large, unsupported format, flaky network on Amazon/Google Maps) or submission timeout preserves the drafted text and stars, flags the failed media item with a retry/remove option, and displays an inline error banner without wiping form state.
  - Subject: Reply submission failure preserves the drafted response and offers one-tap retry.
- **Refusal**
  - Reviewer: Window expired (past 14 days on Airbnb), unverified/ineligible account (not signed in on Google Maps), or automated policy rejection (profanity, PII in photos, conflict of interest, off-topic shipping complaints on Amazon) — shows a clear refusal notice naming the rule and, where applicable, routing to the right channel (e.g., Seller Feedback or Trip Support instead of a product/driver review).
  - Subject: Attempting to edit a locked review after publication or delete a valid customer review — explains the policy boundary and offers the permitted alternative (post a public reply or flag for moderation).
- **Success**
  - Reviewer: Immediate confirmation screen or toast acknowledging the rating/review, showing publication state (live, in moderation, or sealed until counterpart submits) and any contribution points/streak update (Google Maps Local Guides).
  - Subject: Reply appears immediately threaded under the customer review with a brief success toast.

## Where apps differ and why

- **Publication timing — OPTION**: A: Double-blind simultaneous reveal with a hard deadline (Airbnb, 14 days), fits when both parties rate each other and retaliatory scoring must be prevented; B: Immediate public publish or short moderation queue (Google Maps immediate, Amazon 24–48h), fits when reviews are one-way and shoppers/visitors rely on fresh public feedback; C: Rolling anonymous aggregate only (Uber, last 500 trips), fits high-frequency services where exposing per-trip scores harms safety or privacy.
- **Rating granularity — OPTION**: A: Overall stars plus 3–6 mandatory subcategory star scales (Airbnb), fits high-ticket, multi-dimensional experiences; B: Overall stars with conditional branching into compliment badges vs. issue tags (Uber), fits 10-second mobile post-trip feedback where low scores need actionable diagnosis; C: Overall stars plus optional structured attributes/feature ratings (Google Maps, Amazon), fits browsable catalogs where structured facets power search filters.
- **Private vs. public feedback channel — OPTION**: A: Split public review and confidential private note to the subject (Airbnb), fits peer-to-peer hospitality where constructive housekeeping feedback shouldn't permanently scar a public listing; B: Public-only review with optional private support escalation for low scores (Uber, Amazon), fits standardized commerce and transit.
- **Entry & form layout — SLOT (`collection` / `highlight`)**: A: Multi-step guided wizard with one question per screen (Airbnb), fits when capturing 6+ sub-ratings, public text, and private notes without overwhelming mobile users; B: Single scrolling sheet/modal combining stars, tags, text, and photo picker (Google Maps, Amazon, Uber), fits fast voluntary contributions where every extra tap increases abandonment.
- **Bundled post-service gratuity — OPTION**: A: Rating and tip combined on one post-completion screen (Uber), fits tipped local services; B: Pure feedback with no payment control (Airbnb, Google Maps, Amazon), fits fixed-price stays, retail, and public places.

## Slot alternatives (mapped to our catalog)

### Step 1: Prompt / Entry screen
- `header`
  - `Header` (`emphasis: normal`, `detail: brief`) — standard screen title and subtitle; fits single-page flows (Google Maps, Amazon).
  - `Steps` (`emphasis: quiet`, `labels: key`) — progress indicator for multi-step review wizards (Airbnb).
- `summary`
  - `Card` (`emphasis: normal`, `media: thumb`, `detail: brief`, `lead: thumb`) — compact recap of the stay, product, or place being reviewed (Airbnb, Amazon, Google Maps).
  - `Profile` (`emphasis: normal`, `media: thumb`, `detail: brief`, `lead: avatar`) — driver/host identity recap for person-centric ratings (Uber, Airbnb).
- `highlight`
  - `Scale` (`emphasis: hero`, `labels: all`, `tone: neutral`) — prominent 1–5 star selector to start the rating immediately, often presented inside an easily dismissible bottom `Sheet` (`detail: full`) overlaying the home/map view right after service completion (Uber, Google Maps, Amazon, Airbnb on Mobbin & Refero).
- `context`
  - `Banner` (`emphasis: quiet`, `tone: warn`, `detail: brief`) — deadline warning when the review window is closing (Airbnb 14-day limit).
  - `Timer` (`emphasis: quiet`, `figures: short`, `tone: neutral`) — countdown to review window expiry (`style: until`) (Airbnb).
- `actions`
  - `Button` (`emphasis: hero`, `tone: neutral`) — primary "Continue" or "Start review" CTA (all).

### Step 2: Overall rating & structured tags / sub-ratings
- `header`
  - `Steps` (`emphasis: quiet`, `labels: key`) — step position in multi-step review (Airbnb).
  - `Header` (`emphasis: normal`, `detail: brief`) — section heading for single-screen rating (Uber, Google Maps).
- `highlight`
  - `Scale` (`emphasis: hero`, `labels: all`) — overall 1–5 star rating kept visible at top so conditional tags react to it (Uber, Amazon).
- `collection`
  - `Chips` (`arrange: grid`, `emphasis: normal`, `tone: good` or `tone: warn`) — selectable compliment tags on 5 stars or issue tags on 1–4 stars, and quick place attributes (Uber, Google Maps).
  - `Scale` (`arrange: rows`, `detail: brief`, `labels: all`) — stacked subcategory star rows for Cleanliness, Accuracy, Communication, Value, etc. (Airbnb, Amazon).
  - `Choice` (`arrange: rows`, `detail: brief`, `lead: icon`, `trail: check`) — structured multi-choice prompts when each attribute needs a short explanation (Google Maps, Uber issue reasons).
- `actions`
  - `Button` (`emphasis: hero`) — "Next" or "Submit rating" (all).

### Step 3: Written review, media & private feedback
- `header`
  - `Header` (`emphasis: normal`, `detail: brief`) — screen title ("Share your experience") (all).
- `collection`
  - `Field` (`detail: brief`, `labels: key`) — short single-line review headline above the body (Amazon).
  - `Composer` (`emphasis: normal`, `detail: full`, `labels: key`) — multi-line public review text box with character counter (Airbnb, Google Maps, Amazon).
  - `Camera` (`emphasis: normal`, `media: thumb`) + `Gallery` (`arrange: strip`, `aspect: square`, `overflow: peek`) — capture/attach and preview review photos (Google Maps, Amazon).
  - `Composer` (`emphasis: quiet`, `detail: brief`, `labels: key`) paired with `Note` (`emphasis: quiet`, `tone: neutral`) — optional private note visible only to the host/subject (Airbnb).
  - `MISSING:TipSelector` (already proposed in G1) — optional preset + custom gratuity picker bundled on post-ride rating screens (Uber; only when tipping is part of the flow).
- `context`
  - `Banner` (`emphasis: quiet`, `tone: neutral`, `detail: brief`) — concise guideline reminder (public visibility, no personal info, keep on topic) (Amazon, Google Maps, Airbnb).
- `actions`
  - `Button` (`emphasis: hero`) — "Submit review" / "Post" (all).
  - `Actions` (`arrange: rows`, `emphasis: quiet`) — secondary "Skip" or "Save draft" alongside primary submit (Uber, Airbnb).

### Step 4: Confirmation / Blind-hold & Subject Reply
- `highlight`
  - `Success` (`emphasis: hero`, `tone: good`) — immediate confirmation for published or queued reviews (Google Maps, Uber, Amazon).
  - `HandoffReceipt` (`emphasis: normal`, `tone: neutral`, `detail: full`) — sealed double-blind receipt showing submitted state and release rule ("Publishes when both submit or in 14 days") (Airbnb).
- `summary` (Subject inbox / detail)
  - `Review` (`emphasis: normal`, `detail: full`, `figures: exact`) — aggregate star average, 5-bar rating histogram, and published review/reply rows (Amazon, Google Maps, Airbnb).
  - `Stats` (`arrange: grid`, `figures: exact`, `labels: all`) — driver/host rolling rating summary and compliment counts (Uber, Airbnb).
- `collection` (Subject reply)
  - `Review` (`emphasis: normal`, `detail: full`) — the original public review being answered (Airbnb, Google Maps).
  - `Note` (`emphasis: quiet`, `tone: neutral`, `mark: highlight`) — confidential private note shown only to the subject above the public reply box (Airbnb).
  - `Composer` (`emphasis: normal`, `detail: full`, `labels: key`) — public response input (Airbnb, Google Maps).
- `actions`
  - `Button` (`emphasis: hero`) — "Done" / "Post reply" (all).

## Motion

- **Star tap & conditional reveal (60fps.design, Layers, Airbnb, Uber)**: Tapping or scrubbing across the 1–5 star scale fills stars sequentially with spring-physics scale/pop and smooth color transition; selecting 5 stars smoothly slides up/fades in positive compliment chips and optional tip presets, whereas 1–3 stars swaps in targeted diagnostic issue tags without jarring layout jumps (`none` — standard micro-interaction; no dedicated signature needed).
- **Submit confirmation & dismissal (60fps.design, Uber)**: Completing a review or posting a reply triggers a crisp checkmark confirmation (`check_burst` fits the submit confirmation moment), followed by a smooth slide-down or fade-out sheet dismissal returning cleanly to the underlying home or map screen.
- **Aggregate score / contribution points update**: When a new rating updates a Local Guide point total or rolling score summary (`count_up` fits numeric totals; `bars_grow` fits rating-distribution histogram entrance).
- **Double-blind hand-off**: Sealing a review until the counterpart submits (`record_arrive` fits the handoff receipt entering the sealed state; `none` for refusal/error shakes).
- **Refusal / validation error**: Inline focus move and gentle highlight on the missing required star rating or rejected photo (`none`).

## Copy patterns

- **Titles**: "Rate your stay", "How was your trip?", "Write a review", "Reply to this review".
- **Primary action labels**: "Submit review", "Post review", "Post reply", "Continue", "Done".
- **Sub-prompts**: "What went well?" (high rating), "What could have been better?" (low rating), "Add a private note (only visible to your host)", "Add photos".
- **Empty lines**: "Nothing to review right now. Completed trips and orders will show up here.", "No reviews yet. Your average rating will appear after your first few reviews."
- **Waiting lines**: "Your review is sealed. It will be published once your host submits theirs, or when the 14-day window ends.", "Submitting your review—most reviews appear within 48 hours."
- **Refusal lines**: "The 14-day review window for this stay has closed.", "Please remove personal details from photos before posting."

## Catalog synthesis (U26)

The research observations above remain the input. The executable blueprint in `packages/ui/src/catalog/flows/review_rate.ts` keeps `flowSlotFamilies` strictly aligned with each slot's structural job:

- **Kept `flowSlotFamilies` additions and record evidence**:
  - `summary`: added `Review` (aggregate average score, total count, and 5-bar rating histogram via `style: "summary"`, alongside `Stats`) — evidenced by [Amazon](https://www.aboutamazon.com/news/retail/amazon-customer-reviews-star-ratings), [Google Maps](https://support.google.com/maps/answer/6230175?hl=en&co=GENIE.Platform%3DDesktop), and [Airbnb](https://www.airbnb.com/help/article/13).
  - `collection`: added `Scale` (five-level star rating input for overall and subcategory star ratings alongside `Field`) — evidenced by [Uber](https://www.uber.com/gr/en/drive/basics/how-ratings-work/), [Google Maps](https://support.google.com/maps/answer/6230175?hl=en&co=GENIE.Platform%3DDesktop), [Amazon](https://www.aboutamazon.com/news/retail/amazon-customer-reviews-star-ratings), and [Airbnb](https://www.airbnb.com/help/article/13); and added `Review` (list of received public reviews and replies via `style: "list"`, alongside `List`) — evidenced by [Airbnb](https://www.airbnb.com/help/article/13), [Google Maps](https://support.google.com/maps/answer/6230175?hl=en&co=GENIE.Platform%3DDesktop), and [Amazon](https://www.aboutamazon.com/news/retail/amazon-customer-reviews-star-ratings).
  - `related`: added `Gallery` (strip/grid preview of attached review photos alongside `FileList`) — evidenced by [Google Maps](https://support.google.com/maps/answer/6230175?hl=en&co=GENIE.Platform%3DDesktop) and [Amazon](https://www.aboutamazon.com/news/retail/amazon-customer-reviews-star-ratings).
- **Existing slot families used instead of widening**: Written review text, private notes, and public replies use `Field` in `collection` rather than adding `Composer` to `collection`; item/counterpart/review recaps use `Card` in `highlight` (showing reference and counterpart once without repeating them in `KeyValue`) rather than adding `Card`/`Profile`/`Steps` to `summary`; deadline countdowns use `Timer` in `facts` rather than adding `Timer` to `context`.
- **Roles & policy boundary**: `roles` are `["reviewer", "subject"]`. Policy and moderation enforcement from the third role in the overview is modeled by `moderation_hold`, `blind_hold`, `states.waiting`, and `states.refusal` rather than a screenless system role.
- **Proposed component reuse**: Post-service tipping reuses [TipSelector](../components/TipSelector.md); until it is built in `commerce`, `add_tip` uses `Chips` or `Choice` presets alongside `custom_tip` (`Field`).
- **Motion**: Settled confirmation and sealed blind-hold receipts (`published`, `blind_hold`, `reply_posted`, `states.success`) carry `record_arrive` on `HandoffReceipt`; `inbox` carries `count_up` on `Stats`. Pending moderation (`moderation_hold`), `states.waiting`, `states.error`, and `states.refusal` carry no motion signature (`check_burst` belongs to `Checklist` and is not used here).
- **Gallery scope**: Gallery fixtures exercise synthetic stay/ride/order records with conditional low- vs. high-rating tags, draft retention on upload error, expired-window refusal, double-blind sealing, moderation hold, private notes, custom tipping, and host replies; they do not run a live moderation service, media uploader, or payment processor.

[Played gallery flow at 390 px](../evidence/review_rate-390.png) (calm light, simulated records).

## Edge cases

- **Mid-form abandonment & draft recovery**: Users often start a detailed stay/product review and switch apps to fetch photos; drafts should persist locally so stars and text aren't lost.
- **Editing vs. immutability**: Google Maps and Amazon allow editing or deleting published reviews; Airbnb locks reviews once both parties submit (or after 48h if only one has submitted) to protect blind integrity.
- **Unlinked / unverified reviews**: Amazon distinguishes "Verified Purchase" badges from unverified reviews; Google Maps requires a signed-in account and strips anonymous submissions.
- **Out-of-control low ratings**: Uber automatically excludes low ratings caused by traffic, GPS/map errors, or app outages so a subject's rolling average is not unfairly penalized.
- **Off-topic routing**: Customers frequently put shipping or billing complaints into product reviews; good flows detect or warn upfront and link directly to order support or seller feedback.
- **One-sided blind expiry**: In double-blind systems, if only one side submits before the 14-day deadline, that single review still publishes automatically at expiry without waiting forever.
