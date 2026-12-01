# TipSelector

## What it is

A gratuity picker that computes live currency amounts from an order subtotal across 2–4 preset percentage (or flat) options, pairs them inline with a custom currency amount entry and a clear `No tip` choice, and displays the resulting tip total before confirmation.

## Where it is seen

| App | Platform | Source URL | Usage |
| --- | --- | --- | --- |
| DoorDash | iOS, Android, Web | https://help.doordash.com/ | In-flight and post-delivery Dasher tip selector with preset amounts computed from order subtotal plus custom tip entry. |
| Uber Eats | iOS, Android, Web | https://help.uber.com/ | Post-checkout and post-delivery tip adjustment showing percentage presets with live currency totals alongside custom entry. |
| Square | iOS, Android, POS, Web | https://squareup.com/help | Checkout and receipt tipping screen offering percentage presets (or flat presets for low subtotals), `Custom`, and `No tip`. |

## Why nearest existing components and shared axes do not work

* **`Choice` (Core):** Renders static radio/tile options. It has no subtotal binding, cannot dynamically compute and display currency equivalents alongside percentages, and cannot switch inline to a numeric custom-amount input.
* **`AmountPad` (`money` pack):** Full-screen numeric keypad for entering an arbitrary transfer or charge amount from scratch. It has no preset percentage chips, no `No tip` affordance, and no live subtotal calculation.
* **`Counter` (Core):** Stepped integer incrementer; poor ergonomics for percentages or arbitrary decimal currency amounts.
* **Shared variant axes:** No axis (`figures`, `detail`, `arrange`, `emphasis`) can add live subtotal arithmetic or an inline custom-entry mode to `Choice`.

## Data contract

* **Required fields:**
  * `subtotal`: settled numeric order subtotal in minor or major currency units (`number`, `> 0`)
  * `currency`: ISO-4217 currency code (`string`, settled)
  * `presets`: 2–4 preset options (`Array<{ kind: "percent" | "flat"; value: number; recommended?: boolean }>`)
  * `selected`: active selection (`{ kind: "preset"; index: number } | { kind: "custom"; amount: number } | { kind: "none" }`)
* **Optional fields:**
  * `recipient`: display name of the person/team receiving the tip (`string`, e.g. courier or staff name)
  * `maxTip`: optional ceiling to prevent accidental fat-finger entries (`number`)
  * `editableUntil`: optional ISO timestamp if post-delivery tip edits expire (`string`)
* **Settled data requirement:** `subtotal` and `currency` must be settled order data; computed tip amounts are derived deterministically by code from `subtotal * pct` (never model-invented strings).
* **When it must NOT be offered:**
  * When `subtotal` is absent, zero, or not settled.
  * For non-tippable flows (subscriptions, B2B invoices, internal transfers, or domains where tipping is disabled).

## Placement and pick line

* **Placement:** `commerce` pack (`packages/ui/src/packs/commerce/components/TipSelector.tsx`).
* **Pick:** Let a customer pick a tip from subtotal-calculated percentage or flat presets, enter a custom tip amount, or choose no tip. Not static radio options (`Choice`), a full numeric keypad (`AmountPad`), or a full payment summary (`Checkout`).

## Slots

* `actions` (pre-checkout or post-delivery tip step)
* `context` (secondary tipping card on a completed delivery or digital receipt)

## Research records that use it

* [order_track.md](../research/order_track.md)
* [pay_receipt.md](../research/pay_receipt.md)

## States, motion and accessibility

* **States:**
  * `filled`: preset chips showing both percentage and calculated currency amount (e.g., `15% · $4.20`), active selection highlighted, inline custom input revealed when `Custom` is chosen, and explicit `No tip` option.
  * `waiting`: disables preset/custom changes while a post-delivery tip update is committing, keeping the chosen amount visible.
  * `error`: inline validation message if a custom amount is negative, exceeds `maxTip`, or fails to save, preserving the entered value.
  * `empty` / locked: if `editableUntil` has passed, renders the settled tip read-only without editable controls.
* **Motion:** Local `snappy` kit press feedback on preset selection and inline height reveal for the custom input via `KitMotion`; instant cut under reduced motion. No signature animation.
* **Accessibility:** Preset row uses `radiogroup` / `radio` semantics announcing both percentage and computed currency amount; `No tip` is equally reachable by keyboard/screen reader; custom input receives focus when `Custom` is selected and announces validation errors via `aria-live="polite"`.
