# PlanComparison

## What it is

A structured multi-tier subscription and plan selector that displays 2–4 plans side by side or stacked with their current-plan badge, billing interval toggle (monthly vs. annual with savings note), exact recurring price, and comparable feature matrix so a subscriber can pick an upgrade or downgrade in context.

## Where it is seen

| App | Platform | Source URL | Usage |
| --- | --- | --- | --- |
| Apple Subscriptions & iCloud+ | iOS, macOS | https://support.apple.com | Storage and subscription tier list marking the active plan, price per cycle, and capacity comparison. |
| Stripe Customer Billing Portal | Web | https://stripe.com/docs/billing/subscriptions/customer-portal | Self-serve plan switcher comparing eligible tiers, billing intervals, and current-plan indicator. |
| Spotify Account Plan Management | Web, Mobile Web | https://www.spotify.com/account | Side-by-side plan comparison across Individual, Duo, Family, and Student tiers with member caps and monthly price. |
| Notion Workspace Billing | Web, Desktop | https://www.notion.com/help | Plan comparison with monthly/yearly toggle, per-seat pricing, feature differences, and current-tier highlight. |

## Why nearest existing components and shared axes do not work

* **`Choice` (Core):** Flat radio/tile list for selecting one simple option. It cannot bind a billing-interval toggle that recalculates displayed prices across tiers, compare structured feature rows across plans, or distinguish `current` vs. `recommended` vs. `downgrade` eligibility.
* **`Card` (Core):** Single standalone card; repeating `Card`s has no shared selection contract, no synchronized billing-interval switch, and no aligned cross-tier feature comparison.
* **`KeyValue` (Core):** Read-only fact rows for one record, not an interactive multi-tier comparison picker.
* **Shared variant axes:** No shared axis (`arrange`, `detail`, `figures`, `emphasis`) binds synchronized interval pricing, current-plan locking, and cross-tier feature diffs onto `Choice` or `Card`.

## Data contract

* **Required fields:**
  * `plans`: 2–4 settled subscription tiers (`Array<{ id: string; name: string; price: number; currency: string; unit?: string; summary: string; features: Array<{ label: string; included: boolean; value?: string }>; badge?: string }>`)
  * `interval`: active billing interval (`"month" | "year"`)
  * `availableIntervals`: supported intervals (`Array<"month" | "year">`)
  * `currentPlanId`: ID of the subscriber's active plan (`string | null`)
  * `selectedPlanId`: currently selected target plan (`string`)
* **Optional fields:**
  * `annualSavingsNote`: settled percentage or amount saved on annual billing (`string`)
  * `lockedReason`: optional partner/enterprise billing lock preventing plan switches (`string`)
* **Settled data requirement:** `plans`, prices, `currency`, `currentPlanId`, and `availableIntervals` must come from settled billing catalog/subscription data; annual savings text must match actual price deltas.
* **When it must NOT be offered:**
  * When an app has only a single paid tier (use a simple offer `Card` + `Amount` + `Button` instead).
  * For one-time product purchases or add-ons (use `ProductGrid` or `Choice`).

## Placement and pick line

* **Placement:** `commerce` pack (`packages/ui/src/packs/commerce/components/PlanComparison.tsx`).
* **Pick:** Compare 2–4 subscription tiers with a billing-interval switch, current-plan indicator, prices, and feature differences so the user can pick a plan. Not simple radio options (`Choice`), a product catalog (`ProductGrid`), or a checkout receipt (`Checkout`).

## Slots

* `collection` (Plan & interval picker screen in `subscription_plan_change`)
* `highlight` (upgrade paywall screen)

## Research records that use it

* [subscription_plan_change.md](../research/subscription_plan_change.md)

## States, motion and accessibility

* **States:**
  * `filled`: displays all tiers with `Current plan` badge clearly separated from selectable upgrades/downgrades, interval toggle updating prices in place, and selected tier highlighted.
  * `waiting`: keeps tier names and prices anchored while loading proration or plan eligibility.
  * `error` / `refusal`: if `lockedReason` is present (e.g., partner-billed subscription), disables selection and explains where the plan is managed.
* **Motion:** Cut or `fast` crossfade on price figures when switching `month`/`year` (never count-up from zero); `snappy` press feedback on tier selection; instant cut under reduced motion. No signature animation.
* **Accessibility:** Uses `radiogroup` semantics for plan selection, announces `"Current plan"` and price + interval together (`"Pro, $12 per seat per month, selected"`), and pairs check/dash icons with text (`Included` / `Not included`) so feature comparison never relies on color alone.
