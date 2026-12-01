# Cart to order (cart_to_order)

Job: Let a buyer review and adjust cart items, configure fulfillment, delivery instructions, promos, tips, and payment, and place an order with clear confirmation and handoff. Roles: Buyer / Shopper (primary), Fulfiller / Merchant / Courier (secondary handoff).

## References

| App | Platform | Source URL | What we looked at |
| --- | --- | --- | --- |
| Instacart | iOS / Android / Web | https://www.instacart.com/help | Cart review, item replacement preferences ("Refund if out of stock" / specific backup), delivery window picker (Priority vs. scheduled slots), delivery tip presets & custom edit, Place Order and post-delivery tip window |
| DoorDash | iOS / Android / Web | https://help.doordash.com/consumers | Cart review with item modifiers, checkout delivery details (Leave at door / Hand it to me + gate/buzzer instructions), promo/gift card entry, distance-based tip selector, Place Order |
| Amazon Cart & Checkout | iOS / Android / Web | https://www.amazon.com/gp/help/customer/display.html | Cart with quantity steppers and "Save for later" / "Move to cart", free-shipping progress, checkout summary with Change address, Change payment, delivery speed selection, and Place your order |
| Shopify One-Page Checkout & Shop Pay | Web / Mobile | https://shopify.dev/docs/apps/build/checkout | Single-page checkout consolidating contact, delivery, shipping method, discount code, and payment; top-of-page Shop Pay express wallet bypass; dynamic shipping discounts; Thank You / Order Status handoff |
| Instacart (App Store) | iOS | https://apps.apple.com/us/app/instacart-groceries-food/id699648158 | Shipped mobile grocery cart, item replacement controls, and same-day delivery/pickup checkout screens |
| DoorDash (App Store) | iOS | https://apps.apple.com/us/app/doordash-food-grocery-more/id719972451 | Shipped address-first mobile cart, modifier review, drop-off selector, and on-demand checkout flow |
| Shop (App Store) | iOS | https://apps.apple.com/us/app/shop-track-pay-discover/id1223471316 | Consolidated multi-merchant cart, Shop Pay express checkout, and post-purchase order tracking handoff |
| Refero (Checkout & Carts) | Web / iOS | https://refero.design/ | Real-world checkout & cart/bag screen layouts (2-column desktop sticky summary, stripped checkout header, promo & payment sections) |
| Mobbin (Apps Library) | iOS / Android / Web | https://mobbin.com/apps | Multi-screen mobile checkout sequences for DoorDash and Shop from cart review through payment confirmation |
| 60fps.design & Godly | iOS / Web | https://60fps.design / https://godly.website | Production e-commerce micro-interactions: slide-over cart drawers with backdrop blur, odometer price tickers, and CTA-to-checkmark morphs |

## Common flow

### Role: Buyer / Shopper

1. **Cart review screen**
   - Top to bottom: header with store/cart count, optional free-shipping or order-minimum progress bar, list of line items (thumbnail, title, variant/modifiers, unit price, quantity stepper, remove / "Save for later" / replacement preference), optional "Saved for later" section (Amazon), subtotal summary, and sticky checkout CTA.
   - Primary action: **Proceed to checkout** (or **Go to checkout** with live subtotal).
   - Next: opens the checkout screen (prompting sign-in or offering guest/express checkout if unauthenticated).

2. **Checkout screen (single-page or compact accordion)**
   - Top to bottom:
     - Optional **Express checkout** strip at the top (Shop Pay, Apple Pay, Google Pay — Shopify, DoorDash).
     - **Fulfillment & address** section: delivery vs. pickup toggle, shipping/delivery address card with **Change**, drop-off preference ("Leave at door" / "Hand it to me") and delivery instructions note (DoorDash, Instacart).
     - **Delivery speed / window** selector: Priority, Standard, or scheduled time slot with fee/ETA per option (Instacart, Amazon, Shopify).
     - **Payment & promo** section: saved payment method card with **Change** (or inline card form for guests), promo code / gift card / rewards entry.
     - **Tip** selector (on-demand delivery — Instacart, DoorDash): preset percentages/amounts plus custom tip input.
     - **Order summary**: itemized subtotal, shipping/delivery fee, service fee, discounts, estimated tax, tip, and bold order total.
   - Primary action: **Place order** (or **Pay now** with final amount).
   - Next: validates inventory, address, promo, and payment; processes authorization; transitions to order confirmation.

3. **Order confirmation & handoff screen**
   - Top to bottom: confirmation header with checkmark, order number and estimated delivery window, compact receipt summary (items count, delivery address, payment method, total charged), live initial status tracker (e.g., "Order received" / "Finding a shopper"), and quick actions (edit instructions, view receipt, or continue shopping).
   - Primary action: **Track order** (secondary: **Continue shopping**).
   - Next: hands off to the live order tracking / post-purchase experience.

### Role: Fulfiller / Merchant / Courier (handoff)

1. **Incoming order ticket**
   - Top to bottom: order ID and fulfillment SLA/window, itemized pick list with modifiers and buyer replacement preferences (Instacart), and drop-off instructions (DoorDash).
   - Primary action: **Accept order** / **Start picking**.
   - Next: updates buyer's live order status.

## States

- **Empty**
  - *Buyer*: Empty cart illustration/message ("Your cart is empty"), optional "Saved for later" items still accessible below (Amazon), and a primary **Start shopping** CTA.
- **Waiting**
  - *Buyer*: Live recalculation of shipping rates, taxes, or promo discounts when address or code changes (inline spinner/skeleton on affected rows, keeping the rest of the checkout stable); payment tokenization / 3DS challenge / Shop Pay sheet during order placement with locked CTA ("Placing order...").
- **Error**
  - *Buyer*: Invalid, expired, or ineligible promo code (inline field error explaining minimum spend or subtotal-only scope without clearing the form); payment declined or expired card (scrolls to payment section with error banner and **Choose another payment** CTA); item went out of stock or price changed during checkout (banner highlighting the specific item with **Remove** or **Accept new price**).
- **Refusal**
  - *Buyer*: Delivery address outside store/courier radius, cart below minimum order amount, or restricted item (e.g., alcohol/age verification) without required ID/signature -> disables **Place order**, explains the exact blocker, and provides a one-tap fix (change address, add items, or confirm ID policy).
- **Success**
  - *Buyer*: Order placed confirmation with order number, ETA window, receipt breakdown, and immediate transition into live tracking (or post-purchase edit window before shopper/warehouse lock).

## Where apps differ and why

- **Checkout layout density** — `OPTION`
  - A: Single continuous one-page checkout with express wallet buttons at the top (Shopify One-Page Checkout, DoorDash, Instacart), fits mobile and returning buyers where scrolling beats page reloads.
  - B: Collapsible accordion sections with explicit "Use this address" / "Use this payment" confirmations (Amazon desktop/mobile checkout), fits multi-address, multi-payment accounts with complex shipping splits.
- **Postponing items in cart** — `OPTION`
  - A: Built-in "Save for later" shelf directly below the active cart with one-tap "Move to cart" (Amazon), fits broad-catalog retail where carts double as wishlists.
  - B: Remove-only cart items (DoorDash, Instacart, Shopify default), fits perishable or single-session orders where stale saved items cause confusion.
- **Out-of-stock handling at checkout** — `OPTION`
  - A: Per-item replacement preferences ("Pick best match", specific backup item, or "Refund if out of stock") set before placing the order (Instacart), fits grocery shopping where live store inventory fluctuates.
  - B: Hard inventory validation at checkout that blocks or removes unavailable SKUs (Amazon, Shopify), fits warehouse-tracked retail.
- **Tipping & courier instructions** — `SLOT` (`facts` / `collection`)
  - A: Dedicated tip selector (preset percentages/amounts + custom input) and drop-off instructions ("Leave at door" + gate code) on the checkout screen (Instacart, DoorDash), fits on-demand local delivery.
  - B: Omitted entirely (Amazon standard shipping, Shopify parcel checkout), fits parcel-carrier e-commerce.
- **Promo / discount placement** — `SLOT` (`facts` / `summary`)
  - A: Dedicated promo/rewards row opening a picker of available offers plus manual code entry (DoorDash), fits promotion-heavy marketplaces.
  - B: Single collapsible code input inside the order summary (Shopify, Amazon), fits brands avoiding cart abandonment from coupon hunting.

## Slot alternatives (mapped to our catalog)

### Step 1: Cart review screen
- `header`
  - `Header` (`emphasis: normal`, `detail: brief`) — "Cart" with item count or store name; all 4 apps.
- `context`
  - `Progress` (`emphasis: quiet`, `tone: neutral`, `labels: key`) — progress toward free shipping or minimum order threshold; Amazon, Instacart, DoorDash.
  - `Banner` (`emphasis: quiet`, `tone: warn`, `detail: brief`) — price-change or low-stock alert for an item in cart; Amazon, Instacart.
- `collection`
  - `Cart` (`detail: full`, `media: thumb`, `figures: exact`) — full editable line-item list with quantity steppers, modifiers, and per-item actions; all 4 apps.
  - `List` (`arrange: rows`, `media: thumb`, `detail: full`, `trail: value`) — compact read-heavy cart list paired with external `Counter` when line items include replacement rules; Instacart.
- `related`
  - `SavedList` (`arrange: rows`, `media: thumb`, `detail: brief`) — "Saved for later" shelf with quick move-to-cart action; Amazon.
- `summary`
  - `CartBar` (`emphasis: hero`, `figures: exact`) — sticky bottom subtotal + checkout CTA bar on mobile; DoorDash, Instacart.
  - `OrderSummary` (`detail: brief`, `figures: exact`) — right-rail or bottom subtotal card on desktop/web; Amazon, Shopify.
  - `Sheet` (`detail: full`, `overflow: peek`) — contextual slide-over or bottom-sheet cart drawer with backdrop blur keeping storefront context visible while adjusting items and viewing the free-shipping bar; Shopify D2C storefronts (Refero, Godly), Shop app.
- `actions`
  - `Actions` (`arrange: strip`, `emphasis: hero`) — **Proceed to checkout**; all 4 apps.

### Step 2: Checkout screen
- `header`
  - `Header` (`emphasis: normal`, `detail: brief`) — distraction-free "Checkout" bar stripping global navigation chrome to curb drop-off, with back/secure affordance; all 4 apps, Shopify (Refero).
- `highlight`
  - `Actions` (`arrange: strip`, `emphasis: hero`, `lead: icon`) — top-of-page Express Checkout wallet buttons (Shop Pay, Apple Pay, Google Pay); Shopify, DoorDash, Shop.
- `context`
  - `Segmented` (`emphasis: normal`, `labels: all`) — Delivery vs. Pickup mode switch; DoorDash, Instacart, Shopify.
  - `Address` (`detail: brief`, `trail: chevron`) — address-first location pin block anchored at the top of on-demand delivery checkouts because fulfillment radius determines availability; DoorDash (Mobbin, App Store).
- `facts`
  - `Card` (`emphasis: normal`, `lead: icon`, `detail: brief`, `trail: chevron`) — selected delivery address and saved payment method summary rows with tap-to-change; Amazon, DoorDash, Instacart.
  - `Choice` (`arrange: rows`, `detail: full`, `trail: value`, `mark: highlight`) — delivery speed or scheduled time-window picker (Priority, Standard, 1-hour slot) and drop-off preference ("Leave at door" / "Hand it to me"); Instacart, DoorDash, Amazon, Shopify.
  - `Field` (`detail: brief`, `labels: key`) — delivery instructions (gate code, buzzer, drop-off note); DoorDash, Instacart.
  - `Promo` (`emphasis: normal`, `detail: brief`) — promo code, gift card, or rewards entry and applied discount chip; DoorDash, Shopify, Amazon.
  - `MISSING:TipSelector` — courier/shopper tip selector bound to `{ subtotal, presets[], selectedPreset, customAmount, currency, onChange }` with live total recalculation; Instacart, DoorDash.
- `summary`
  - `Checkout` (`detail: full`, `figures: exact`, `labels: all`) — unified checkout summary and payment confirmation block; Shopify, Amazon.
  - `OrderSummary` (`detail: full`, `figures: exact`, `labels: all`) — itemized breakdown (subtotal, delivery fee, service fee, discounts, tax, tip, total); all 4 apps.
- `actions`
  - `Actions` (`arrange: rows`, `emphasis: hero`) — **Place order** with final total; all 4 apps.

### Step 3: Order confirmation & handoff screen
- `summary`
  - `Success` (`emphasis: hero`, `detail: full`, `tone: good`) — order confirmed headline, order number, and ETA; all 4 apps.
- `highlight`
  - `OrderStatus` (`detail: full`, `tone: good`) — live initial fulfillment stage ("Order placed" -> "Preparing" -> "On the way"); DoorDash, Instacart, Shopify.
  - `HandoffReceipt` (`detail: full`, `figures: exact`) — compact order receipt with address, payment method, and total charged; Amazon, Shopify.
- `actions`
  - `Actions` (`arrange: rows`, `emphasis: normal`) — **Track order** and **Continue shopping**; all 4 apps.

### Fulfiller / Courier: Incoming order ticket
- `facts`
  - `WorkQueueRow` (`lead: number`, `detail: full`, `trail: badge`) — incoming order with SLA/window badge; DoorDash, Instacart.
  - `Checklist` (`arrange: rows`, `lead: check`, `media: thumb`, `detail: full`) — pick list with modifiers and replacement rules; Instacart.
  - `Note` (`emphasis: normal`, `detail: full`) — highlighted delivery instructions from buyer; DoorDash, Instacart.

## Motion

- **Cart drawer & line-item adjustments (60fps.design, Godly, Layers)**: Slide-over cart sheets enter with spring physics and a subtle backdrop blur, staggering line items cleanly; removing an item uses a smooth slide-and-collapse transition so remaining rows glide up without jumping. Adding or incrementing quantities bounces the cart badge subtly and rolls numeric subtotals/totals odometer-style as free-shipping progress bars fill dynamically. Existing signature: `count_up` when the order total or free-shipping progress updates; `none` for standard step navigation.
- **Hand-off (cart -> checkout & section disclosure)**: Smooth sheet, shared-element thumbnail glide, or page transition from cart into checkout, with fluid height-expand animations when toggling promo-code inputs, shipping methods, or mobile summary accordions. Existing signature: `none` for standard navigation.
- **Confirm (order placed — 60fps.design, Layers)**: The primary **Pay now** / **Place order** button morphs in place into a loading spinner (preventing double-submits) and resolves into an expanding checkmark confirmation burst when payment succeeds, followed by the order status or receipt card settling into view. Existing signature: `check_burst` on order placement; `record_arrive` for the receipt/order-status card appearing.
- **Refusal (out-of-stock, promo invalid, or payment declined)**: Immediate scroll-to-section and inline error highlight (with subtle icon morphing from warning to valid check once corrected) without clearing valid fields. Existing signature: `none`.

## Copy patterns

- **Titles**: "Your cart", "Checkout", "Delivery details", "Order summary", "Order confirmed".
- **Primary action labels**: "Proceed to checkout", "Place order", "Pay $XX.XX", "Apply", "Track order".
- **Empty lines**: "Your cart is empty. Add items from a store to get started."
- **Waiting lines**: "Calculating shipping and tax...", "Applying promo code...", "Placing your order...".
- **Reassurance lines**: "You won't be charged until you place your order." / "You can adjust your tip for up to 24 hours after delivery."

## Edge cases

- **Price or stock change between cart and submit**: An item's price or availability can shift while the buyer is in checkout; good apps surface a targeted banner on the affected item instead of failing with a generic error.
- **Promo scope & stacking limits**: Most apps allow only one promo code and apply it only to the merchandise subtotal (excluding taxes, service fees, and tips — DoorDash); error copy must explain why a valid code didn't discount fees.
- **Post-placement edit lock**: Once a shopper accepts a grocery order (Instacart) or fulfillment begins (Amazon/Shopify), the delivery window and address can no longer be self-edited; confirmation screens clearly distinguish what is still editable (e.g., drop-off note or post-delivery tip) from what requires support.
- **Multi-merchant or split-shipment carts**: Carts containing items from different warehouses or delivery speeds (Amazon) split into separate shipment groups on checkout, each with its own ETA and shipping option.
- **Express wallet address/discount sync**: Launching Shop Pay or Apple Pay must still run server-side shipping rules and automatic discounts (Shopify Functions) so the wallet sheet total matches the store's rules.
- **Tip adjustment after delivery**: On-demand apps like Instacart lock tip edits during active shopping/delivery and re-open them for a fixed window (e.g., 24 hours) after delivery on the order receipt screen.
