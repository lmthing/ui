# Subscription plan change (subscription_plan_change)

Job: Let a subscriber inspect their current plan, switch tiers, billing intervals, or seat counts, review proration and feature impact, and confirm or schedule the change (including cancellation). Roles: Subscriber / Billing Admin (primary), Plan Member (secondary in shared/team plans).

## References

| App | Platform | Source URL | What we looked at |
| --- | --- | --- | --- |
| Apple Subscriptions & iCloud+ | iOS / macOS | https://support.apple.com | Manage Account Storage / Subscriptions entry, Change Storage Plan vs. Downgrade Options split, end-of-cycle downgrade timing, storage/feature-loss warnings, password re-auth |
| Stripe Customer Billing Portal | Web | https://stripe.com/docs/billing/subscriptions/customer-portal | Self-serve plan switch, quantity/seat update, upcoming-invoice proration preview (`create_prorations` vs. `always_invoice`), scheduled end-of-period downgrades, cancellation reason & retention offers |
| Spotify Account Plan Management | Web / Mobile Web | https://www.spotify.com/account | Manage your plan -> Change plan flow across Individual, Duo, Family, and Student; immediate upgrade vs. next-billing-date downgrade; member selection on plan-size reduction; partner-billed lockout |
| Notion Workspace Billing | Web / Desktop | https://www.notion.com/help | Settings -> Billing -> Change plan, monthly/yearly interval switching, per-seat mid-cycle proration vs. open-seat retention on member removal, workspace limit impact warnings |
| Spotify (App Store) | iOS | https://apps.apple.com/us/app/spotify-music-and-podcasts/id324684580 | Shipped iOS consumer subscription context and account/plan surfaces alongside cross-platform web billing boundaries |
| Notion (App Store) | iOS | https://apps.apple.com/us/app/notion-notes-tasks-ai/id1232780281 | Shipped iOS workspace navigation and minimalist settings hierarchy framing workspace plan and seat-limit upgrades |
| Refero (Cancel Subscription & Pricing) | Web / iOS | https://refero.design?pageType=Cancel+Subscription | Curated real-product cancellation and plan-comparison flows (including Canva, HBO Max, ElevenLabs, Jasper AI) illustrating reason surveys, retention offers, and end-of-cycle effective dates |
| Mobbin (Apps & Flows) | iOS / Web | https://mobbin.com/browse/apps | Cataloged subscription, paywall, and account billing flows for Spotify, Notion, and consumer SaaS apps (`https://mobbin.com/explore/flows`) |
| 60fps.design, Layers & Godly | iOS / Web | https://60fps.design | Motion references for elastic monthly/yearly billing switches, dynamic savings-pill scale transitions (`https://layers.to`), and Notion/Stripe restrained layout reflows (`https://godly.website`) |

## Common flow

### Role: Subscriber / Billing Admin

1. **Plan overview screen**
   - Top to bottom: page header with current plan badge, current billing summary (plan name, price, renewal date, seat/storage usage), payment method and billing history links, and a primary action to change plan or cancel.
   - Primary action: **Change plan** (secondary: **Cancel subscription** or **Manage seats**).
   - Next: opens the plan picker (or downgrade/cancel branch).

2. **Plan & interval picker screen**
   - Top to bottom: header, optional billing-interval switcher (Monthly vs. Yearly with savings callout), optional seat/quantity adjuster, list or comparison of eligible tiers highlighting the current plan and price differences, and a bottom action bar.
   - Primary action: **Continue** / **Select plan** (disabled while current plan and interval are unchanged).
   - Next: if upgrading or changing interval/seats, opens the review & proration screen; if downgrading below current usage or member count, opens a downgrade impact / member-keep step first.

3. **Downgrade impact / cancellation reason screen (conditional — downgrades & cancellations)**
   - Top to bottom: warning banner stating when current benefits end, itemized list of features, storage quota, or members affected, optional member-retention selector (e.g., Spotify Family -> Duo) or cancellation reason picker + optional retention offer (Stripe Portal, Spotify).
   - Primary action: **Continue to review** or **Confirm downgrade / cancel** (secondary: **Keep current plan**).
   - Next: advances to final confirmation or directly commits the scheduled change.

4. **Review & proration confirmation screen**
   - Top to bottom: header, before/after plan summary, effective-date callout (immediate for upgrades, end of billing cycle for downgrades), itemized proration breakdown (unused-time credit, new-plan charge, due today, next renewal amount and date), payment method row, and legal/auto-renewal disclosure.
   - Primary action: **Confirm & pay** (for immediate upgrades with balance due) or **Schedule change** (for end-of-cycle downgrades).
   - Next: submits the change, runs payment authorization or re-authentication if required, and transitions to confirmation.

5. **Confirmation screen**
   - Top to bottom: success header with confirmation icon, summary receipt (new plan, effective date, amount charged or credited, next billing date), and links to return to settings or download invoice.
   - Primary action: **Done** / **Back to billing**.
   - Next: returns to the updated plan overview screen showing either the active new plan or a "Scheduled change" banner.

### Role: Plan Member (shared / team plans)

1. **Managed plan status screen**
   - Top to bottom: header, read-only plan summary identifying the plan manager / workspace admin, notice explaining that billing changes are restricted to the manager, and a secondary action to leave the shared plan.
   - Primary action: **Leave plan** (or **Contact billing admin**).
   - Next: opens a leave-plan confirmation explaining reversion to the free tier and any switching cooldown (e.g., Spotify's 12-month Duo/Family switch limit).

## States

- **Empty**
  - *Subscriber*: No active paid subscription (on free tier or expired). Shows free-tier summary with a single primary CTA (**Upgrade plan**) leading directly to the plan picker.
  - *Plan Member*: Not attached to a shared plan; shows standard individual plan overview.
- **Waiting**
  - *Subscriber*: Live proration recalculation when toggling billing interval, tier, or seat count (inline shimmer/skeleton on the price summary while keeping the selection interactive); payment authorization / 3DS / Apple password prompt during submit with disabled primary CTA and progress indicator.
  - *Plan Member*: Loading current membership status.
- **Error**
  - *Subscriber*: Payment decline on immediate upgrade (inline error banner on review screen with a **Update payment method** shortcut, preserving selected tier); proration preview timeout (retry action without losing selection); failed invoice / past-due balance blocking a downgrade (Notion, Stripe) with a **Pay past-due balance** CTA.
  - *Plan Member*: Network error when leaving plan; shows retry banner.
- **Refusal**
  - *Subscriber*: Subscription is billed via a third-party store or carrier (Apple App Store, Google Play, telco — Spotify, Notion) -> plan controls are disabled and replaced by a neutral/warn banner naming the billing partner and linking out. Active downgrade blocked because workspace usage exceeds lower-tier hard limits (e.g., storage or active seats) -> explains exact delta to clear first.
  - *Plan Member*: Non-admin attempts to change plan -> read-only state naming the plan manager; or cooldown refusal (already switched family/duo plan within 12 months).
- **Success**
  - *Subscriber*: Immediate upgrade shows paid receipt and unlocks new features right away; scheduled downgrade/cancel shows confirmation with the exact date the change takes effect and a persistent **Undo / Cancel scheduled change** option on the billing overview.
  - *Plan Member*: Confirmation that the member has left the shared plan and reverted to the free tier without losing personal library/data.

## Where apps differ and why

- **Downgrade entry placement** — `OPTION`
  - A: Downgrade and cancel live inside the same plan picker list as upgrades (Spotify, Notion, Stripe Portal), fits when all tiers are peer options and users compare them together.
  - B: Upgrades are shown directly while downgrades and cancellation sit behind a separate "Downgrade Options" gate with re-authentication (Apple iCloud+), fits when downgrading risks data-sync interruption and warrants deliberate friction.
- **Plan presentation** — `SLOT` (`collection`)
  - A: Stacked radio rows with price and short capacity label (Apple iCloud+, compact mobile Stripe Portal), fits when tiers differ primarily along one dimension (storage or seats).
  - B: Multi-tier comparison cards or feature matrix with current-plan badge and feature checklists (Notion, Spotify, desktop Stripe Portal), fits when tiers bundle distinct feature sets.
- **Proration billing timing** — `OPTION`
  - A: Immediate invoice and card charge for the prorated difference on upgrade (Notion, Stripe `always_invoice`), fits when immediate access must be backed by immediate settlement.
  - B: Proration line items added to the next cycle's invoice or handled via full-cycle rollover (Stripe `create_prorations`, Spotify upgrades), fits when minimizing off-cycle card charges and payment failures.
- **Mid-cycle seat removal** — `OPTION`
  - A: Removing a member frees an already-paid seat for reassignment and reduces billing only at next renewal (Notion), fits per-seat workspaces with frequent collaborator churn.
  - B: Direct seat-count decrement with prorated credit applied to the next invoice (Stripe Portal quantity update), fits license-pool B2B subscriptions.
- **Cancellation retention step** — `OPTION`
  - A: Interstitial reason survey plus optional pause or coupon offer before final cancel (Stripe Portal, Spotify), fits consumer/SMB SaaS optimizing churn recovery.
  - B: Direct cancel confirmation with effective-date summary and no survey (Apple Subscriptions), fits OS-level subscription managers prioritizing speed and trust.

## Slot alternatives (mapped to our catalog)

### Step 1: Plan overview screen
- `header`
  - `Header` (`emphasis: normal`, `detail: brief`, `trail: none`) — standard settings sub-page title; Apple, Notion, Stripe.
- `summary`
  - `AccountCard` (`emphasis: normal`, `detail: full`, `trail: value`, `tone: neutral`) — when showing active plan name, price, and next renewal date as a billing card; Stripe, Spotify.
  - `Card` (`emphasis: normal`, `detail: full`, `mark: highlight`) — when pairing plan title with a storage/seat usage bar; Apple iCloud+, Notion.
- `context`
  - `Banner` (`emphasis: normal`, `tone: warn`, `detail: full`) — when a downgrade/cancellation is already scheduled, a payment is past due, or billing is managed by a third-party partner; all 4 apps.
- `facts`
  - `KeyValue` (`labels: all`, `figures: exact`, `group: sections`) — renewal date, payment method summary, billing email, active seats; Stripe, Notion.
  - `Progress` (`emphasis: quiet`, `tone: neutral`, `labels: key`) — storage or seat utilization against plan limit; Apple iCloud+, Notion.
- `actions`
  - `Actions` (`arrange: rows`, `emphasis: normal`) — primary **Change plan** + secondary **Cancel subscription**; Spotify, Stripe, Notion.

### Step 2: Plan & interval picker screen
- `header`
  - `Header` (`emphasis: normal`, `detail: brief`) — picker title and back navigation; all 4 apps.
- `context`
  - `Segmented` (`emphasis: normal`, `labels: all`) — Monthly vs. Yearly billing interval toggle; Layers and Refero pricing flows consistently place this directly above the tier cards so price deltas update in place; Notion, Stripe, Refero.
  - `Banner` (`emphasis: quiet`, `tone: good`, `detail: brief`) — annual savings callout (e.g., "Save 20%") paired inline with the interval toggle; Notion, Stripe, Layers.
- `collection`
  - `MISSING:PlanComparison` — structured multi-tier comparison (tier cards or feature matrix bound to `plans[]`, `currentPlanId`, `interval`, `features[]`, and `onSelect`); fits when tiers differ across multiple features and billing intervals; Notion, Spotify, Stripe Portal, Apple iCloud+, Refero.
  - `Choice` (`arrange: rows`, `detail: full`, `trail: value`, `mark: highlight`) — compact single-dimension tier list (e.g., 50 GB / 200 GB / 2 TB); Apple iCloud+, mobile Stripe Portal, Mobbin.
- `facts`
  - `Counter` (`emphasis: normal`, `figures: exact`, `labels: key`) — seat/license quantity stepper when plans are seat-priced; Notion, Stripe Portal.
- `actions`
  - `Actions` (`arrange: strip`, `emphasis: hero`) — sticky footer with **Continue** and selected price summary; all 4 apps.

### Step 3: Downgrade impact / cancellation reason screen
- `header`
  - `Header` (`emphasis: normal`, `detail: brief`) — states the target downgrade or cancellation action; all 4 apps.
- `context`
  - `Banner` (`emphasis: normal`, `tone: warn`, `detail: full`) — highlights effective date and warns about feature or sync loss; Apple iCloud+, Notion, Spotify.
- `collection`
  - `List` (`arrange: rows`, `lead: icon`, `detail: full`, `tone: warn`) — itemized list of features or limits the user will lose; Apple iCloud+, Notion.
  - `Checklist` (`arrange: rows`, `lead: check`, `media: avatar`, `detail: brief`) — selecting which members to keep when shrinking a shared plan (e.g., Family -> Duo); Spotify.
  - `Choice` (`arrange: rows`, `detail: brief`) — cancellation reason survey; Stripe Portal, Spotify.
- `highlight`
  - `Promo` (`emphasis: normal`, `detail: full`, `tone: good`) — optional retention discount or pause offer before cancelling; Stripe Portal.
- `facts`
  - `Field` (`detail: brief`, `labels: key`) — optional free-text feedback note; Stripe Portal, Spotify.
- `actions`
  - `Actions` (`arrange: rows`, `emphasis: normal`) — primary **Keep current plan** vs. destructive/secondary **Continue to cancel** (or vice versa depending on neutrality); all 4 apps.

### Step 4: Review & proration confirmation screen
- `header`
  - `Header` (`emphasis: normal`, `detail: brief`) — review step title; all 4 apps.
- `summary`
  - `OrderSummary` (`detail: full`, `figures: exact`, `labels: all`) — itemized proration credit, prorated new-plan charge, tax, and total due today; Stripe Portal, Notion.
  - `KeyValue` (`labels: all`, `figures: exact`, `group: sections`) — before/after plan, effective date, next renewal date and amount; Apple, Spotify.
- `highlight`
  - `Amount` (`emphasis: hero`, `figures: exact`, `labels: key`) — prominent "Due today" figure (including `$0.00` for scheduled downgrades); Stripe Portal, Notion.
- `facts`
  - `AccountCard` (`emphasis: quiet`, `detail: brief`, `trail: chevron`) — payment method on file with quick-change link; Stripe Portal, Notion, Spotify.
  - `Note` (`emphasis: quiet`, `detail: brief`) — auto-renewal and billing-cycle legal disclosure; all 4 apps.
- `actions`
  - `Actions` (`arrange: rows`, `emphasis: hero`) — **Confirm & pay** or **Schedule change**; all 4 apps.

### Step 5: Confirmation screen
- `summary`
  - `Success` (`emphasis: hero`, `detail: full`, `tone: good`) — confirmation icon, headline, and effective-date subtitle; all 4 apps.
  - `HandoffReceipt` (`detail: full`, `figures: exact`) — compact receipt with plan name, effective date, amount charged, and invoice reference; Stripe Portal, Notion.
- `actions`
  - `Actions` (`arrange: rows`, `emphasis: normal`) — **Done** and secondary **View invoice** / **Manage members**; all 4 apps.

### Plan Member: Managed plan status screen
- `context`
  - `Banner` (`emphasis: normal`, `tone: neutral`, `detail: full`) — explains that the plan is managed by another account and cannot be billed here; Spotify, Notion.
- `facts`
  - `KeyValue` (`labels: all`, `detail: brief`) — plan tier, manager name, current member status; Spotify, Notion.
- `actions`
  - `Actions` (`arrange: rows`, `emphasis: normal`) — **Leave plan**; Spotify.

## Motion

- **Hand-off (interval toggle & proration recalculation)**: Good apps smoothly update price figures when switching Monthly/Yearly or changing seats without jarring layout jumps. On 60fps.design and Layers, billing-interval toggles use elastic thumb travel with subtle track color cross-dissolve and a crisp scale-in on the "Save %" badge, while Notion/Stripe patterns featured on Godly rely on gentle opacity fades and fluid layout reflows as prorated totals recalculate. Existing signature: `count_up` for live price/proration figure updates; `none` for instant interval tab switching.
- **Confirm (plan switch / schedule committed)**: Apps transition to a crisp stroke-drawn confirmation checkmark with slight scale overshoot (60fps.design success patterns) or slide the updated receipt card into place once the payment or schedule write succeeds. Existing signature: `check_burst` on confirmation; `record_arrive` when the updated billing receipt settles into place.
- **Refusal (blocked downgrade, partner-billed lock, or declined card)**: Apps surface an immediate inline warning banner or a brief, restrained horizontal shake on the invalid payment row (60fps.design payment-sheet failure pattern) without navigating away. Existing signature: `none` (keep refusal calm, static, and readable).

## Copy patterns

- **Titles**: "Manage your plan", "Choose a plan", "Review your change", "Before you downgrade", "Plan updated".
- **Primary action labels**: "Change plan", "Continue to review", "Confirm and pay", "Schedule downgrade", "Cancel subscription", "Keep current plan".
- **Empty lines**: "You are on the Free plan. Upgrade anytime to unlock higher limits."
- **Waiting lines**: "Calculating prorated total...", "Updating your subscription...", "Confirming payment...".
- **Scheduled-change reassurance**: "Your current plan stays active until [date]. No charge today."

## Edge cases

- **Third-party / store-managed billing**: Subscribers who signed up via Apple App Store, Google Play, or a mobile carrier cannot switch or cancel in-app on web; the flow must detect the billing source up front and route them to the external store with clear instructions.
- **Unpaid / past-due invoices**: Attempting to downgrade or cancel while an invoice is past due can stall scheduled changes; apps surface the open balance and require settling or explicitly acknowledging it before changing tiers.
- **Usage exceeding target tier**: Downgrading storage (Apple iCloud+) or workspace blocks/members (Notion) below current usage must explain whether data is preserved read-only, syncing pauses, or seats must be freed first.
- **Shared-plan member shrink & cooldowns**: Moving from Family to Duo requires choosing which members retain access; members leaving or joining shared plans may hit annual switch limits (Spotify's 12-month rule).
- **Pending scheduled change already exists**: Opening "Change plan" when a downgrade or cancellation is already queued should show the pending state and offer "Keep current plan" (undo) or "Replace scheduled change" rather than silently stacking schedules.
- **Proration timestamp drift**: On long-open review screens, the previewed proration amount can drift slightly by the time the user confirms; backend confirmation should anchor to the previewed `proration_date` or warn if the total changed.
