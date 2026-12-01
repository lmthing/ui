# Returns and refund (returns_refund)

Job: Let a customer initiate a return, exchange, or reservation cancellation, check policy eligibility, choose a resolution and drop-off or shipping method, see the exact refund breakdown, and track the refund to completion (with store/host handoff where applicable). Roles: Customer / Guest (primary), Store Associate / Merchant / Host (secondary).

## References

| App | Platform | Source URL | What we looked at |
| --- | --- | --- | --- |
| Amazon Returns | iOS / Android / Web | https://www.amazon.com/gp/help/customer/display.html | Orders -> Return or replace items, reason dropdown + comment, refund method choice (gift card balance vs. original payment), box-free QR drop-off picker (UPS Store, Kohl's, Whole Foods, Locker+), return QR code handoff |
| Target Online Returns & Drive Up | iOS / Android / Web | https://help.target.com | Purchase History -> Start a Return, In-Store barcode vs. Drive Up return vs. free prepaid mail-in label, Drive Up "Start trip" -> "I'm here" parking spot check-in, automatic original-payment or eGiftCard refund |
| Loop Returns (Shopify) | Web / Shopify POS | https://www.loopreturns.com | Self-serve Shopify return portal, variant/advanced exchanges, Instant Exchange with 7-day card authorization hold (`EXC-` replacement order), in-store drop-off QR code scanned by associate in Shopify POS |
| Airbnb Cancellation & Refund | iOS / Android / Web | https://www.airbnb.com/help | Trips -> Cancel reservation, 24-hour grace period & policy tiers (Flexible/Moderate/Firm/Strict), itemized refund breakdown (nightly rate, cleaning fee, service fee, taxes, non-refundable coupons), host payout & calendar unblock |
| Amazon Shopping (App Store) | iOS | https://apps.apple.com/app/amazon-shopping/id297606951 | Shipped iOS order tracking progress screens, barcode/visual lookup tools, and order-history entry points into self-serve returns |
| Target (App Store) | iOS | https://apps.apple.com/app/target-shop-style-save/id297430070 | Shipped iOS digital wallet/barcode scanning surfaces, store locator context, and order/Drive Up handoff UI |
| Airbnb (App Store) | iOS | https://apps.apple.com/app/airbnb/id401626265 | Shipped iOS trip detail cards, booking calendar states, and guest-host messaging threads anchoring cancellation and refund transparency |
| Refero & Mobbin | Web / iOS | https://refero.design?pageType=Checkout | Curated e-commerce order summary and cancellation patterns on Refero alongside Mobbin mobile flows (`https://mobbin.com/browse/apps`) for Amazon, Target, and Airbnb order/trip management |
| 60fps.design & Layers | iOS / Web | https://60fps.design | Motion references for spring-loaded bottom sheets, FLIP height morphing when toggling refund/drop-off options, stroke-drawn confirmation checkmarks, and refund progress timeline cards (`https://layers.to`) |

## Common flow

### Role: Customer / Guest

1. **Order / reservation item selection screen**
   - Top to bottom: header with order or trip reference, policy eligibility summary (return window deadline or cancellation tier), selectable list of items with thumbnails, prices, and eligibility badges (ineligible/final-sale items muted with explanation).
   - Primary action: **Continue** (enabled once at least one eligible item is selected, or skipped directly to reason/breakdown for single-reservation cancellations like Airbnb).
   - Next: opens the reason and condition step.

2. **Reason & condition screen**
   - Top to bottom: header, selected item summary, reason selector (e.g., wrong size, defective, changed plans), optional free-text note, and optional photo upload when claiming damage or defect.
   - Primary action: **Continue**.
   - Next: opens resolution & refund method selection (or directly to refund breakdown for cancellations).

3. **Resolution & refund method screen**
   - Top to bottom: header, resolution options (Exchange for another variant/item, Store credit / Gift card balance with faster payout or bonus, Refund to original payment method), optional variant picker when exchanging, and Instant Exchange hold disclosure when applicable (Loop Returns).
   - Primary action: **Continue**.
   - Next: for physical goods, opens the return drop-off / shipping method screen; for digital/service cancellations (Airbnb), advances straight to the refund breakdown review.

4. **Drop-off / shipping method screen (physical goods)**
   - Top to bottom: header, list of return logistics options (printer-free QR drop-off at nearby store/partner, Drive Up curbside return, prepaid mail-in label), fee/packaging badge per option (e.g., "No box or label needed", "Free"), and optional map/list of nearby drop-off locations.
   - Primary action: **Continue to review** / **Confirm return**.
   - Next: opens final review & refund breakdown (or directly generates the return pass).

5. **Review & refund breakdown screen**
   - Top to bottom: header, policy check summary explaining why the refund is full or partial, itemized refund breakdown (item/nightly subtotal, taxes, shipping/cleaning/service fees, deductions or restocking fees, net refund total), destination account/card, and expected refund timeline.
   - Primary action: **Confirm return** or **Cancel reservation**.
   - Next: commits the return/cancellation, issues RMA or cancels booking, and navigates to the handoff / tracking screen.

6. **Return pass & refund tracking screen**
   - Top to bottom: confirmation banner, scannable QR code or barcode pass (with instructions on what to bring and deadline to drop off) or Drive Up check-in trigger (Target), printable label download if mail-in, and a live step tracker (Initiated -> Dropped off / In transit -> Received -> Refund issued).
   - Primary action: **Save pass / Screenshot** or **Start Drive Up trip** (secondary: **View refund details**).
   - Next: updates as carrier scans or store associate receives the item until refund settles.

### Role: Store Associate / Merchant / Host

1. **Return intake / cancellation notice screen**
   - Top to bottom: *Store associate (Target / Loop POS)*: QR/barcode scanner or pending drop-off queue row, item list with expected condition and return reason, and refund/credit trigger. *Host (Airbnb)*: cancellation alert banner, updated payout breakdown (if partial payout applies), and confirmation that dates are unblocked on the calendar.
   - Primary action: *Associate*: **Scan & accept return** (or **Flag discrepancy**). *Host*: **View calendar** / **Review payout**.
   - Next: marks return received, triggers refund or releases Instant Exchange card hold, and sends receipt to the customer.

## States

- **Empty**
  - *Customer*: No active returns in the returns tab; shows a calm empty state with a shortcut to **View recent orders**.
  - *Associate / Host*: No pending drop-offs or cancellations in queue.
- **Waiting**
  - *Customer*: Evaluating policy eligibility or generating a prepaid carrier label / QR pass (loading indicator on the CTA); post-submission waiting state ("Waiting for drop-off by [date]" or "In transit — refund processes after carrier scan").
  - *Associate*: Submitting POS return intake and syncing refund/credit state to the order system.
- **Error**
  - *Customer*: Label/QR generation service timeout (retry action without losing selected items/reason); Instant Exchange card authorization failure (prompts to switch to standard exchange or update card); Drive Up check-in location error (manual parking-spot entry fallback).
  - *Associate*: Unreadable or expired QR code (fallback to manual RMA / order number lookup).
- **Refusal**
  - *Customer*: Return window closed, item marked final sale or non-returnable, or reservation past free-cancellation cutoff with `$0` refund -> clearly explains the governing policy rule, shows the exact deadline that passed, and offers an alternative path (e.g., **Contact support** or **Keep reservation**). In Loop POS, attempting an in-store drop-off on an exchange-only return explains that exchanges must ship via carrier or be handled in-store.
  - *Associate*: Item fails physical inspection or does not match RMA -> records refusal/discrepancy reason and holds refund.
- **Success**
  - *Customer*: Return authorized with immediate QR pass / label, or cancellation confirmed with exact refund total, destination method, and settlement window (e.g., instant to gift card balance vs. 3–5 business days to original card).
  - *Associate / Host*: Return logged as received and refund/credit queued; host calendar automatically unblocked.

## Where apps differ and why

- **Exchange vs. refund emphasis** — `OPTION`
  - A: Refund to original payment or store balance is the primary path (Amazon, Target, Airbnb), fits high-SKU marketplaces and service bookings where exact exchanges are uncommon.
  - B: Variant/catalog exchange and "Shop Now" bonus credit are promoted ahead of cash refunds, including Instant Exchange backed by a temporary card hold (Loop Returns), fits DTC apparel and footwear brands minimizing revenue loss.
- **Physical handoff channel** — `SLOT` (`collection` / `highlight`)
  - A: Printer-free QR code at third-party partner counters or lockers (Amazon at UPS/Kohl's/Whole Foods, Loop POS), fits customers without printers or boxes.
  - B: Curbside Drive Up check-in flow with "On the way" and "I'm here" spot entry (Target), fits big-box retailers with existing curbside operations.
  - C: Printable prepaid shipping label (Target mail-in, Amazon mail-in, Loop mail-in), fits remote customers without nearby drop-off partners.
- **Refund timing trigger** — `OPTION`
  - A: Refund or replacement ships upon carrier drop-off scan or temporary card hold (Amazon gift card refund at scan, Loop Instant Exchange 7-day hold), fits high-trust or low-fraud items to maximize customer satisfaction.
  - B: Refund issues only after warehouse receipt and inspection (standard mail-in returns, high-value electronics), fits high-ticket or fraud-sensitive categories.
- **Fee & policy transparency** — `SLOT` (`facts` / `summary`)
  - A: Line-by-line refund calculator showing what is refunded vs. withheld (nightly rate, cleaning fee, service fee, taxes, coupons — Airbnb), fits multi-component bookings with time-tiered policies.
  - B: Simple single-line refund total with optional return-shipping fee callout (Amazon, Target), fits retail orders where full item + tax refund is the norm.

## Slot alternatives (mapped to our catalog)

### Step 1: Order / reservation item selection screen
- `header`
  - `Header` (`emphasis: normal`, `detail: brief`) — order number or trip name; all 4 apps.
- `context`
  - `MISSING:PolicyCheck` — structured eligibility and deadline check bound to `{ policyName, eligible, deadline, rules[] }` showing return window or cancellation tier status before the user commits; Amazon, Target, Loop Returns, Airbnb.
  - `Banner` (`emphasis: quiet`, `tone: neutral`, `detail: brief`) — lightweight return-window reminder when all items share one simple policy; Target.
- `collection`
  - `Checklist` (`arrange: rows`, `lead: check`, `media: thumb`, `detail: full`, `trail: value`) — multi-item selection from an order with prices and eligibility marks; Amazon, Target, Loop Returns.
  - `Card` (`emphasis: normal`, `media: cover`, `detail: full`) — single reservation card when cancelling an entire stay; Airbnb.
- `actions`
  - `Actions` (`arrange: strip`, `emphasis: hero`) — **Continue** with selected item count; Amazon, Target, Loop Returns.

### Step 2: Reason & condition screen
- `header`
  - `Header` (`emphasis: normal`, `detail: brief`) — "Why are you returning this?"; Amazon, Target, Loop Returns.
- `collection`
  - `Choice` (`arrange: rows`, `detail: brief`, `trail: none`) — structured return/cancellation reason list; all 4 apps.
- `facts`
  - `Field` (`detail: brief`, `labels: key`) — optional comment explaining defect or issue; Amazon, Loop Returns.
  - `Camera` (`aspect: square`, `detail: brief`) — optional photo proof for damaged or wrong items; Loop Returns, Amazon.
- `actions`
  - `Actions` (`arrange: strip`, `emphasis: hero`) — **Continue**; all 4 apps.

### Step 3: Resolution & refund method screen
- `header`
  - `Header` (`emphasis: normal`, `detail: brief`) — "How would you like to be refunded?"; Amazon, Loop Returns.
- `collection`
  - `Choice` (`arrange: rows`, `detail: full`, `trail: badge`, `mark: highlight`) — compares Exchange, Store Credit (with "Instant" or bonus badge), and Original Payment Method; Amazon, Loop Returns, Target.
  - `VariantPicker` (`arrange: strip`, `detail: brief`) — selects replacement size/color inline when exchanging; Loop Returns.
- `context`
  - `Banner` (`emphasis: normal`, `tone: neutral`, `detail: full`) — explains temporary card authorization hold and 7-day drop-off deadline for Instant Exchange; Loop Returns.
- `actions`
  - `Actions` (`arrange: strip`, `emphasis: hero`) — **Continue**; all 4 apps.

### Step 4: Drop-off / shipping method screen
- `header`
  - `Header` (`emphasis: normal`, `detail: brief`) — "Choose how to return"; Amazon, Target, Loop Returns.
- `collection`
  - `Choice` (`arrange: rows`, `lead: icon`, `detail: full`, `trail: badge`) — QR drop-off ("No box/label"), Drive Up, or Mail-in prepaid label; Amazon, Target, Loop Returns.
- `related`
  - `MapPins` (`aspect: wide`, `detail: brief`) — nearby drop-off counters, lockers, or retail stores within radius; Amazon, Target, Loop Returns.
- `actions`
  - `Actions` (`arrange: strip`, `emphasis: hero`) — **Continue** / **Confirm return**; Amazon, Target, Loop Returns.

### Step 5: Review & refund breakdown screen
- `header`
  - `Header` (`emphasis: normal`, `detail: brief`) — "Review your refund"; all 4 apps.
- `context`
  - `MISSING:PolicyCheck` — confirms exact policy tier and cutoff applied to the calculation; Airbnb, Loop Returns.
- `summary`
  - `OrderSummary` (`detail: full`, `figures: exact`, `labels: all`) — itemized refund breakdown (items/nights, taxes, fees refunded or withheld, net total); Airbnb, Loop Returns, Amazon.
  - `KeyValue` (`labels: all`, `figures: exact`, `group: sections`) — compact breakdown when only subtotal, tax, and destination account are needed; Target.
- `highlight`
  - `Amount` (`emphasis: hero`, `figures: exact`, `labels: key`, `tone: good`) — prominent net refund amount; Airbnb, Amazon, Loop Returns.
- `actions`
  - `Actions` (`arrange: rows`, `emphasis: hero`) — **Confirm return** / **Cancel reservation** (secondary: **Keep item / Keep reservation**); all 4 apps.

### Step 6: Return pass & refund tracking screen
- `summary`
  - `Success` (`emphasis: normal`, `detail: brief`, `tone: good`) — confirms return started or reservation cancelled; all 4 apps.
- `highlight`
  - `PassCard` (`emphasis: hero`, `detail: full`) — scannable QR code or barcode pass with RMA number and drop-off deadline; Amazon, Target, Loop Returns.
  - `HandoffReceipt` (`detail: full`, `figures: exact`) — refund confirmation receipt when no physical drop-off is needed (e.g., Airbnb cancellation or keep-item refund); Airbnb, Amazon.
- `collection`
  - `OrderStatus` (`detail: full`, `tone: neutral`) — step-by-step return and refund milestone tracker; Layers refund-progress cards and Amazon Shopping tracking screens pair explicit state pills (`Processing`, `Funds Returned`, `Action Required`) with expected settlement dates; Amazon, Target, Loop Returns, Layers.
  - `Steps` (`arrange: rows`, `detail: full`, `lead: number`) — packing/drop-off instructions or Drive Up check-in steps ("On the way" -> "I'm here"); Target, Amazon.
- `actions`
  - `Actions` (`arrange: rows`, `emphasis: normal`) — **Save QR code**, **Print label**, or **Start Drive Up trip**; Amazon, Target, Loop Returns.

### Store Associate / Host: Return intake & cancellation screen
- `collection`
  - `WorkQueueRow` (`lead: thumb`, `detail: full`, `trail: badge`) — pending in-store drop-off or Drive Up arrival; Target, Loop POS.
  - `Camera` (`aspect: square`, `detail: brief`) — QR/barcode scanner for associate intake; Loop POS, Target.
- `facts`
  - `KeyValue` (`labels: all`, `figures: exact`) — RMA details, item list, or host payout adjustment; Loop POS, Airbnb.
- `actions`
  - `Actions` (`arrange: strip`, `emphasis: hero`) — **Accept return** / **Issue refund** (associate) or **View calendar** (host); Loop POS, Target, Airbnb.

## Motion

- **Hand-off (QR pass generation & Drive Up arrival)**: Smoothly reveals the scannable return pass once confirmed, or transitions from "On the way" to "I'm here" during curbside check-in. When switching between drop-off options or opening a pass sheet (60fps.design sheet/FLIP layout patterns), containers morph height smoothly on a tight spring while keeping the QR pass itself completely static once settled for reliable counter scanning. Existing signature: `record_arrive` when the pass/receipt card settles in; `none` for static QR readability.
- **Confirm (return submitted / refund issued)**: Crisp completion feedback when the RMA is created or the refund posts — stroke-drawn checkmark with subtle scale overshoot (60fps.design confirmation patterns) paired with clear milestone progression in the refund status card (Layers refund-status patterns). Existing signature: `check_burst` on confirmation; `count_up` if animating the live refund total as items are toggled.
- **Refusal (expired window, final sale, or `$0` refund)**: Static warning callout without playful motion so the user reads the exact policy reason clearly. Existing signature: `none`.

## Copy patterns

- **Titles**: "Start a return", "Why are you returning this?", "Choose your refund", "Pick a drop-off option", "Review your refund", "Your return pass".
- **Primary action labels**: "Start return", "Continue", "Confirm return", "Cancel reservation", "Start Drive Up trip", "Save QR code".
- **Empty lines**: "No returns in progress. Eligible items from your recent orders can be returned here."
- **Waiting lines**: "Checking return eligibility...", "Creating your return pass...", "Waiting for drop-off by [date]. Refund starts once scanned."
- **Policy clarity lines**: "Full refund if cancelled before [date/time]. Service fees and coupons are non-refundable after that window."

## Edge cases

- **Mixed-eligibility multi-item orders**: An order may contain both returnable items and final-sale/expired items; ineligible items stay visible in a muted state with the specific reason rather than disappearing silently.
- **Split payment methods & gift cards**: Orders paid with a mix of gift card and credit card (or Target GiftCard / Airbnb coupons) must show how much returns to each instrument and clearly flag non-refundable coupons.
- **Instant Exchange unreturned-item charge**: When a replacement ships immediately under a card hold (Loop Returns), the UI must make the 7-day drop-off deadline and automatic charge-on-no-scan rule unmistakable.
- **Poor connectivity at drop-off counter**: Customers frequently lose signal inside retail stores; apps email the QR code and remind users to screenshot or save the pass offline (Amazon, Target).
- **Partial refund disputes / extenuating circumstances**: When policy yields a partial or `$0` refund (Airbnb late cancel, damaged-on-arrival retail item), the flow must provide a clear escalation path to support or a "Fix an issue" branch rather than a dead end.
- **Host-initiated cancellation vs. guest cancellation**: When a host cancels (Airbnb), the guest gets an automatic full refund and rebooking help while the host sees penalty fees and blocked calendar dates — reversing the financial direction of the flow.
