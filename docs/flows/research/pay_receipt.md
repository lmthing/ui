# Payment & Receipt (`pay_receipt`)

Job: Let a payer review and authorize a payment cleanly, receive immediate proof of settlement, and revisit, share, or resolve the receipt later while the payee tracks payment status. Roles: Payer, Payee / Merchant.

## References

| App | Platform | Source URL | What we looked at |
| --- | --- | --- | --- |
| Stripe Checkout | Web / Mobile Web | https://docs.stripe.com/payments/checkout/custom-success-page | Hosted/embedded checkout summary, server-verified confirmation screen (`session_id`), green checkmark hero, email receipt notice, bordered transaction summary card (reference ID with copy, masked card last-4, amount, timestamp), collapsible line items, clear return CTA. |
| Apple Pay & Apple Wallet | iOS / watchOS / Web | https://developer.apple.com/design/human-interface-guidelines/apple-pay | Native authorization sheet (merchant context, card art + last-4, concise line items, shipping/contact, biometric double-click prompt), post-purchase confirmation guidelines, Wallet Transaction Details screen (bold signed amount, merchant icon, timestamp, card used, store map snippet, Report an Issue, linked Wallet order tracking). |
| Cash App | iOS / Android | https://cash.app/help | Minimalist P2P send confirmation with animated green checkmark, oversized amount display, recipient avatar + `$Cashtag`, concise receipt list (status, funding source, date, transaction ID), single thumb-zone `Done` CTA, pending/failed state clarity. |
| Venmo | iOS / Android | https://help.venmo.com/ | Social-context P2P payment receipt showing recipient avatar and `@username`, memo note with emoji, privacy audience badge, funding source and status rows, post-payment actions (`Done`, share/split, feed interaction). |
| Square | iOS / Android / POS / Web | https://squareup.com/help | In-person POS tip selection (preset percentages + custom tip + no tip), digital receipt delivery choice (email / SMS / no receipt) with card-linked auto-receipts, and digital receipt screen embedding private smiley/frowny merchant feedback and direct resolution loop. |
| Cash App (App Store) | iOS | https://apps.apple.com/us/app/cash-app/id711129419 | Shipped iOS preview screens showing `$Cashtag` / QR P2P send flow, oversized numeric balance typography, and streamlined dark/high-contrast confirmation surfaces. |
| Venmo (App Store) | iOS | https://apps.apple.com/us/app/venmo/id351727428 | Shipped iOS preview screens for social payment feed rows with emoji notes, multi-friend bill-split requests, and card/wallet transaction summaries. |
| Square POS (App Store) | iOS | https://apps.apple.com/us/app/square-point-of-sale-pos/id335393788 | Shipped iOS preview screens showing fast item-grid checkout, Tap to Pay on iPhone / QR wallet tender options, and daily sales ledger views. |
| Refero (Checkout & Payment Method) | Web / iOS | https://refero.design?pageType=Checkout | Curated real-product checkout and payment method screens (`https://refero.design?uxPattern=Payment+Method`) illustrating sticky order totals, masked card rows, and post-checkout receipt states. |
| Mobbin (Flows) | iOS / Web | https://mobbin.com/explore/flows | Shipped fintech and commerce flows under Checkout, Payment Methods, and Money Transferring comparing immediate confirmation heroes against ledger detail views. |
| 60fps.design & Godly | iOS / Web | https://60fps.design | Motion references for spring-loaded payment bottom sheets, FLIP height morphing on option changes, SVG stroke-drawn success checkmarks, and Stripe-style smooth card state transitions (`https://godly.website`, `https://layers.to`). |

## Common flow

### Payer

1. **Payment review & authorization**
   - Top to bottom: header with merchant or recipient identity, amount due (or entered P2P amount) with optional tip selector and line-item breakdown (subtotal, tax, fees, total), selected funding instrument (card art/network + last 4 digits or wallet balance) with option to switch, optional memo/note or delivery address.
   - Primary action: Authorize payment (`Pay $49.00` / biometric confirm / `Send`).
   - Next: Enters brief processing state, then transitions immediately to **Payment confirmation**.
2. **Payment confirmation (immediate receipt)**
   - Top to bottom: animated success indicator and headline (`Payment successful` / `You paid Sarah`), hero amount paid, counterparty/merchant summary, concise receipt facts (status, funding source, date/time, copyable reference ID), optional receipt delivery choice (`Email`, `Text`, `No receipt` on POS) or email-sent reassurance line, optional quick feedback prompt.
   - Primary action: Dismiss or continue (`Done`, `Back to merchant`, or `View order`).
   - Next: Exits the checkout flow or opens the **Saved receipt / transaction detail** view.
3. **Saved receipt / transaction detail (history)**
   - Top to bottom: header with `Share` / `Download` action, hero signed amount and status badge (`Completed`, `Pending`, `Refunded`, `Disputed`), merchant/counterparty profile (with optional physical location map in Apple Wallet), itemized breakdown or P2P memo note, full payment metadata (card/account used, authorization vs. settlement timestamp, transaction ID), secondary support/dispute actions.
   - Primary action: Share or download receipt (`Download PDF` / `Share receipt`) or resolve a problem (`Report an issue`).
   - Next: Opens native share/export sheet or launches support/dispute flow.

### Payee / Merchant

1. **Payment status & ledger**
   - Top to bottom: header with period summary and status filter (`Paid`, `Pending`, `Overdue`, `Refunded`), list of incoming payments or invoices with payer name, amount, method, and status badge.
   - Primary action: Open a payment record or send a reminder/link (`Send reminder` / `Copy payment link`).
   - Next: Opens the **Payee payment detail** screen.
2. **Payee payment detail**
   - Top to bottom: header with invoice/receipt number, payment status card showing paid vs. due amount, method, and installment history, linked itemized invoice/order, private customer feedback (Square), and settlement actions.
   - Primary action: Record manual payment (`Mark paid`), send receipt (`Resend receipt`), or issue refund (`Refund`).
   - Next: Updates status for both roles and sends an updated receipt to the payer.

## States

### Payer

- **Empty**: No past receipts or transactions yet. Good apps show a calm empty state explaining that receipts appear automatically after the first payment, with an optional primary CTA (`Send money` or `Add a card`).
- **Waiting**: Two distinct waiting sub-states:
  - *Authorizing / processing*: Primary button locks with a spinner (`Processing…`) to prevent double charges; navigation away is discouraged until settlement or webhook confirmation returns.
  - *Pending settlement*: Shows an amber/neutral `Pending` badge (e.g., temporary card hold, bank ACH clearing, or unaccepted P2P transfer) with clear wording that the final amount or clearing time may update (Apple Wallet, Cash App).
- **Error**: Network timeout or gateway unreachable after tapping Pay. Good apps never silently re-charge; they clearly state whether the payment status is uncertain, instruct the user to check activity before retrying, and offer a safe status-refresh action.
- **Refusal**: Card declined, insufficient funds, biometric auth cancelled, or risk block. Good apps keep the payer on the review screen (no dead-end error page), highlight the funding method in bad tone with a plain reason (`Card declined — try another method`), and let the user switch cards immediately.
- **Success**: Payment settled. Immediate visual closure via animated checkmark + haptic feedback, bold amount, counterparty name, receipt delivery reassurance (`Receipt sent to name@example.com`), and a thumb-zone `Done` CTA.

### Payee / Merchant

- **Empty**: No payments received yet. Offers a direct action to create an invoice or share a payment link.
- **Waiting**: Invoice or payment request sent, awaiting payer action. Shows `Due` / `Waiting` status with due date and a `Send reminder` action.
- **Error**: Payout or refund call failed. Preserves transaction record and displays an actionable retry banner.
- **Refusal**: Chargeback, disputed payment, or expired payment link. Marks the transaction in bad tone with evidence/response deadline and dispute details.
- **Success**: Payment captured or refunded cleanly. Updates balance/status immediately and offers `Resend receipt`.

## Where apps differ and why

- **Immediate confirmation vs. archival receipt detail** — **SLOT** (`header` / `highlight`):
  A: Celebratory full-screen confirmation hero with animated checkmark and single `Done` CTA (Stripe Checkout, Cash App, Venmo), fits right after authorization to eliminate buyer anxiety;
  B: Neutral, data-dense archival transaction card with map snippet, merchant category, and issuer dispute tools (Apple Wallet), fits when reviewing past charges days or weeks later.
- **Itemized line-item receipt vs. flat P2P summary** — **SLOT** (`facts`):
  A: Structured line items with quantities, unit prices, subtotal, tax, tip, and discounts (Stripe Checkout, Apple Pay sheet, Square), fits commercial goods and services purchases;
  B: Single signed amount paired with a short personal memo and privacy setting (Cash App, Venmo), fits peer-to-peer transfers where line-item accounting adds friction.
- **Pre-payment / POS tipping step** — **OPTION**:
  A: Interactive tip screen with preset percentage pills computed from subtotal plus custom amount and `No tip` (Square), fits in-person hospitality and service checkouts;
  B: No tipping control at checkout (Stripe SaaS Checkout, Apple Wallet retail tap, Cash App/Venmo P2P), fits fixed-price goods, subscriptions, and personal transfers.
- **Digital receipt delivery & feedback loop** — **OPTION**:
  A: Explicit post-tap receipt delivery picker (`Email`, `SMS`, `None`) with private merchant feedback embedded in the receipt (Square), fits physical POS where the merchant does not yet have the buyer's account;
  B: Automatic email or in-app ledger receipt with zero extra prompts (Stripe Checkout, Apple Wallet, Cash App, Venmo), fits authenticated digital checkouts.
- **Social visibility & memo** — **OPTION**:
  A: Public/friends/private audience toggle with emoji memo and post-payment likes/comments (Venmo), fits social P2P networks;
  B: Strictly private receipt visible only to payer and payee (Apple Wallet, Stripe, Cash App, Square), fits commerce and private finance.

## Slot alternatives (mapped to our catalog)

### Screen 1: Payment review & authorization (Payer)

- `header`
  - `Header` (`emphasis:normal`, `detail:brief`) — screen title (`Checkout`, `Review & pay`, `Send money`) with back/close action (Stripe, Cash App, Venmo).
  - `Sheet` (`emphasis:hero`, `detail:full`) — modal bottom sheet presentation for express/native wallet authorization (Apple Pay).
- `summary`
  - `Amount` (`emphasis:hero`, `figures:exact`, `tone:neutral`) — prominent total to be charged before confirmation (Cash App, Venmo, Square).
  - `Checkout` (`emphasis:normal`, `detail:full`, `figures:exact`) — fulfillment mode, payment method selection, and computed basket total for goods orders (Stripe Checkout, Apple Pay).
  - `MoneyTransfer` (`emphasis:hero`, `detail:full`, `figures:exact`) — named recipient, funding source, transfer speed, and fee breakdown for P2P payments (Cash App, Venmo).
- `highlight`
  - `MISSING:TipSelector` — preset tip percentages/amounts computed from subtotal plus custom amount and `No tip` (`{ subtotal, currency, presets, selected, customAmount }`); appears in Square POS (and Toast) during checkout/receipt flow; cannot be cleanly expressed with `Choice` or `AmountPad` alone because presets dynamically compute currency values from subtotal and pair inline with custom entry.
  - `AmountPad` (`emphasis:hero`, `figures:exact`) — numeric keypad for entering an ad-hoc P2P amount before review (Cash App, Venmo).
- `facts`
  - `OrderSummary` (`emphasis:quiet`, `detail:full`, `figures:exact`) — collapsible line-item breakdown (subtotal, tax, shipping, discount) (Stripe Checkout, Apple Pay, Refero checkout patterns).
  - `AccountCard` (`emphasis:normal`, `detail:brief`, `media:icon`, `trail:chevron`) — selected payment card art, network, and last-4 digits with tap-to-switch; Refero payment-method screens consistently keep this to a single compact row above the primary CTA (Apple Pay, Cash App, Refero).
  - `Note` (`emphasis:quiet`, `detail:brief`) — editable memo/note attached to a P2P transfer, often paired with emoji and split-bill tags in shipped Venmo screens (Venmo, Cash App).
- `actions`
  - `Button` (`emphasis:hero`, `tone:good`, `lead:icon`) — primary authorization CTA (`Pay $49.00`, `Confirm with Face ID`, `Send $45.00`) pinned in the thumb zone (Stripe, Apple Pay, Cash App, Venmo, Mobbin).

### Screen 2: Payment confirmation (Payer)

- `header`
  - `Success` (`emphasis:hero`, `tone:good`, `detail:full`) — animated confirmation checkmark, headline (`Payment successful`), email receipt subtext, and `outcome:"done"` with receipt reference (Stripe Checkout, Cash App, Venmo).
- `summary`
  - `Amount` (`emphasis:hero`, `figures:exact`, `tone:neutral`) — large centered paid amount with currency symbol (Cash App, Venmo, Apple Wallet).
- `context`
  - `Profile` (`emphasis:normal`, `lead:avatar`, `detail:full`) — recipient or merchant avatar, display name, and handle (`$Cashtag` / `@username`) (Cash App, Venmo).
  - `Note` (`emphasis:quiet`, `detail:full`) — P2P memo note and privacy indicator (Venmo, Cash App).
- `facts`
  - `KeyValue` (`arrange:rows`, `detail:full`, `labels:all`) — status, funding source (`Visa •••• 4242`), timestamp, and copyable reference/transaction ID (Stripe Checkout, Cash App, Venmo).
  - `OrderSummary` (`emphasis:normal`, `detail:brief`, `figures:exact`) — itemized goods receipt with quantities and fulfillment details (Stripe Checkout, Square).
- `related`
  - `Choice` (`arrange:strip`, `emphasis:quiet`, `lead:icon`) — POS digital receipt delivery choice (`Email`, `Text`, `No receipt`) (Square).
  - `Review` (`emphasis:quiet`, `detail:brief`) — quick private merchant experience rating embedded in the receipt (Square).
- `actions`
  - `Actions` (`arrange:strip`, `emphasis:hero`) — primary `Done` / `Return to store` CTA plus secondary `Share receipt` or `Download PDF` (Stripe, Cash App, Venmo, Square).

### Screen 3: Saved receipt / transaction detail (Payer)

- `header`
  - `Header` (`emphasis:normal`, `detail:brief`, `trail:none`) — merchant/counterparty title with share/export action (Apple Wallet, Cash App, Venmo).
- `summary`
  - `Amount` (`emphasis:hero`, `figures:exact`, `tone:neutral`) — signed transaction amount (`-$24.50`) with status badge (`Completed`, `Pending`, `Refunded`) (Apple Wallet, Cash App, Venmo).
- `highlight`
  - `MapPins` (`emphasis:quiet`, `aspect:wide`, `detail:brief`) — localized physical storefront map snippet for in-person card charges (Apple Wallet).
  - `OrderSummary` (`emphasis:normal`, `detail:full`, `figures:exact`) — linked itemized receipt when merchant supplies rich order metadata (Apple Wallet, Stripe, Square).
- `facts`
  - `KeyValue` (`arrange:rows`, `detail:full`, `labels:all`) — card/account used (last 4 digits only), authorization/settlement timestamps, merchant category, and transaction reference ID (Apple Wallet, Stripe, Cash App, Venmo).
  - `HandoffReceipt` (`emphasis:normal`, `detail:full`) — when a payment or claim receipt is handed off across roles and awaits counterparty acknowledgement (`waiting` / `received` / `returned`).
- `actions`
  - `Actions` (`arrange:rows`, `emphasis:quiet`, `trail:chevron`) — `Download receipt`, `Share receipt`, `Contact merchant`, and `Report an issue` (Apple Wallet, Stripe, Cash App).

### Screen 4: Payment status & ledger (Payee / Merchant)

- `header`
  - `Header` (`emphasis:normal`, `detail:brief`) — payments/receipts ledger title with search or period filter.
- `collection`
  - `Transactions` (`arrange:rows`, `group:dates`, `figures:exact`, `detail:full`) — chronological money-in/out entries grouped by day with status (`posted`, `pending`, `disputed`) (Cash App, Venmo, Square).
  - `Receipts` (`arrange:rows`, `detail:full`, `figures:exact`) — stored purchase evidence with scans and review ticks when archiving expense receipts.
- `highlight`
  - `PaymentStatus` (`emphasis:hero`, `detail:full`, `figures:exact`) — single client payment status (derived `paid`, `due`, `overdue`, `part paid`) with method, installments, and mark-paid/remind actions.
  - `Invoice` (`emphasis:normal`, `detail:full`, `figures:exact`) — full itemized bill with tax, discount, deposit, and PDF download (`download: true`).
- `actions`
  - `Actions` (`arrange:strip`, `emphasis:normal`) — `Resend receipt`, `Send reminder`, `Mark paid`, or `Issue refund`.

## Motion

- **Hand-off (sheet open / review-to-receipt transition)**: Native payment sheets (Apple Pay, Stripe, 60fps.design payment-sheet references) enter on a high-tension, low-bounce spring while subtly scaling down and dimming the underlying backdrop; toggling shipping or payment options uses smooth FLIP height morphing rather than abrupt container jumps. Transitioning from `Processing…` to the confirmation receipt settles swiftly (also common in Layers receipt-modal shots) so the payer feels immediate closure. Fits `record_arrive` for the receipt card settling into view.
- **Confirm (payment authorized / settled)**: Real shipped confirmations tracked on 60fps.design and Layers morph the processing spinner into a circular badge that pops in with slight overshoot while the checkmark stroke draws sequentially (~250ms), optionally paired with a restrained ripple or haptic tap (Cash App, Venmo, Apple Pay, Stripe), while monetary totals settle crisply (Godly/Stripe card state patterns). Fits `check_burst` on the confirmation hero and `count_up` when summarizing a settled total or balance change.
- **Refusal (declined card / failed transfer / cancelled biometric)**: Apps keep refusal tight and readable — either a brief, localized horizontal shake on the sheet/card row (observed in 60fps.design payment-sheet failure clips) or an inline bad-tone banner with zero celebratory motion so the payer immediately sees why it failed and can switch funding methods. Fits `none`.

## Copy patterns

- **Screen titles**: `Review & pay`, `Payment confirmed`, `Receipt`, `Transaction details`, `Payments`.
- **Confirmation headlines**: `Payment successful`, `You paid $45.00 to Sarah`, `Thanks for your order`, `Payment pending`.
- **Primary action labels**: `Pay $49.00`, `Send $45.00`, `Done`, `Download receipt`, `Share receipt`, `View order`, `Try another card`, `Report an issue`.
- **Waiting lines**: `Processing payment…`, `Pending — final amount may update when settled.`, `Waiting for bank transfer to clear.`
- **Empty lines**: `No receipts yet.`, `Your payments and receipts will appear here.`, `No pending payments.`

## Edge cases

- **Double-charge prevention & idempotent retry**: Once the payer taps Pay, lock the primary button immediately and verify settlement server-side (Stripe webhook + session lookup) so a browser refresh or flaky network never triggers a duplicate charge.
- **Temporary authorizations & tip adjustments**: Fuel stations, hotels, and restaurants place an initial hold that later settles at a different amount (Apple Wallet, Square); label these `Pending — amount may change` rather than `Completed`.
- **Partial & full refunds**: A refunded receipt must preserve the original transaction record while clearly showing the refunded amount, refund date, and destination card (`Refunded $24.50 to Visa •••• 4242`).
- **PCI / privacy masking**: Never display full card numbers (PANs) or raw account numbers on screen, in PDF exports, or in shared receipt images; show only card network/art and last 4 digits (`Visa •••• 4242`).
- **Browser drop before confirmation page loads**: In web redirects (Stripe Checkout), a user may close the tab right after paying; backend webhooks must trigger email receipts and fulfillment independently of whether the confirmation screen rendered.
- **Guest checkout without an account**: Do not block payment confirmation behind account creation (Apple Pay HIG); show the full receipt immediately and offer optional account creation or receipt email afterward.
- **Auto-linked POS receipts privacy**: Automatically emailing receipts based on card tokens (Square) speeds up repeat checkouts, but apps should clearly show where the receipt was sent and provide a one-tap way to update or unlink the email address.

## Core blueprint slot mapping

When synthesized into the core catalog blueprint (`packages/ui/src/catalog/flows/pay_receipt.ts`), every screen uses only components registered in `flowSlotFamilies` and shared variant axes:

| Slot | Blueprint component / allowed variants | Role in `pay_receipt` |
| --- | --- | --- |
| `header` | `Header` (`emphasis: normal`, `detail: brief`) | Names the current payment step, receipt, or payee ledger without mixing in app chrome ([Stripe][stripe], [Apple HIG][hig]). |
| `summary` | `HandoffReceipt` (`detail: full`); `Note` (`tone: neutral \| warn`); `Stats` (`arrange: grid \| rows`) | Tracks pending or settled payment proof, subtotal/delivery guidance, and payee period totals (`count_up`) ([Apple Pay][apple], [Square][square]). |
| `highlight` | `Success` (`detail: full`); `Card` (`emphasis: hero \| normal`, `media: icon \| none`, `detail: full`, `tone: good \| neutral`); `Empty` (default) | Alternates between celebratory confirmation hero and dense transaction card, plus empty receipt history ([Stripe][stripe], [Cash App][cash], [Apple Pay][apple]). |
| `collection` | `List` (`arrange: rows`, `lead: none \| icon`, `trail: value \| chevron \| none`); `Card` (`emphasis: hero \| normal`, `media: none \| icon`, `detail: full`); `Chips` (`lead: none`); `Choice` (`detail: full`); `Field` (`detail: full`) | Alternates itemized lines vs. flat P2P summary on `charge`, preset vs. custom tip entry, memo/dispute forms, delivery channel picker, and payee ledger items ([Stripe][stripe], [Venmo][venmo], [Square][square]). |
| `facts` | `KeyValue` (`arrange: rows \| grid`, `lead: none \| icon`); `HandoffReceipt` (`detail: full`) | Holds masked method (`•••• 4242`), reference ID, timestamps, and settled receipt proof ([Stripe][stripe], [Apple Pay][apple], [Apple HIG][hig]). |
| `related` | `List` (`arrange: rows`, `lead: none`, `trail: value \| chevron`); `FileList` (`detail: full \| brief`); `Timeline` (`detail: full \| brief`) | Links custom tip entry, and alternates itemized lines, downloadable PDF receipt, and authorization/settlement timeline on `receipt_detail` ([Stripe][stripe], [Apple Pay][apple]). |
| `actions` | `Button` (default); `Actions` (`arrange: grid \| rows`) | Single explicit pay/confirm/refund trigger on task screens; paired share/issue or resend/refund actions on archival detail screens ([Apple Pay][apple], [Square][square]). |
| `context` | `Note` (`tone: neutral \| warn`); `Banner` (`tone: bad`) | Separates pending-hold warnings, card-declined refusals, and uncertain network-timeout banners with safe status checks ([Apple HIG][hig]). |

- **Proposed component reuse**: `TipSelector` ([component proposal](../components/TipSelector.md)) covers subtotal-calculated tip presets, inline custom entry, and `No tip`. Until it is built, `select_tip` uses `Chips` or `Choice` for presets alongside a `Custom tip` row leading to a numeric `Field` (`custom_tip`).
- **Motion signatures**: `record_arrive` plays only on settled `HandoffReceipt` outcomes (`confirmed`, `delivery_saved`, `receipt_resent`, `refunded`, `states.success`), and `count_up` plays on `ledger` (`Stats`). Pending holds, refusals, disputes awaiting review, and network-error checks carry no arrival motion ([Apple HIG][hig]).

[Played gallery flow at 390 px](../evidence/pay_receipt-390.png) (calm light, simulated records).

[stripe]: https://docs.stripe.com/payments/checkout/custom-success-page
[apple]: https://developer.apple.com/design/human-interface-guidelines/apple-pay
[cash]: https://cash.app/help
[venmo]: https://help.venmo.com/
[square]: https://squareup.com/help
[hig]: https://developer.apple.com/design/human-interface-guidelines/feedback
