import { prompt } from "../../entry/flow-order_track.generated";
import type { FlowBlueprint } from "./blueprint";
import { flowDesignGuidance, screenParts } from "./screens";

const { alt, screen, step, facts, handoff, field } = screenParts("doordash");
const customer = step("customer");
const fulfillment = step("fulfillment");

const etaSummary = [
  ...alt(
    "Banner",
    "Show a rolling arrival window or live minute countdown when kitchen prep or traffic shifts minute to minute.",
    { tone: ["neutral"], media: ["icon"] },
    "doordash",
    "uber_eats",
  ),
  ...alt(
    "Stats",
    "Show discrete stop counts and stage progress when multi-day carrier transit makes exact minutes unreliable.",
    { arrange: ["grid"] },
    "amazon",
    "shop",
  ),
];

const trackerHighlight = [
  ...alt(
    "Card",
    "Summarize the live courier stage, destination and pickup or drop-off mode as the nearest core stand-in for DeliveryTracker.",
    { emphasis: ["hero"], media: ["none"], detail: ["full"] },
    "doordash",
    "uber_eats",
    "amazon",
  ),
  ...alt(
    "HandoffReceipt",
    "Show the durable carrier or pickup milestone receipt with order reference when live GPS telemetry is absent.",
    { detail: ["full"] },
    "shop",
    "amazon",
  ),
];

const deliveredHighlight = alt(
  "Success",
  "Confirm verified delivery or pickup with timestamp and drop-off spot.",
  { detail: ["full"] },
  "doordash",
  "uber_eats",
  "amazon",
  "hig",
);

const itemizedRows = alt(
  "List",
  "Keep the itemized order breakdown compact and scannable beside delivery facts.",
  { arrange: ["rows"], lead: ["none"], trail: ["value"], detail: ["brief"] },
  "doordash",
  "uber_eats",
  "shop",
);

export const orderTrack: FlowBlueprint<"order_track"> = {
  ...prompt,
  id: "order_track",
  title: "Track an order",
  roles: ["customer", "fulfillment"],
  references: {
    doordash: {
      app: "DoorDash",
      url: "https://help.doordash.com/",
      observation:
        "Live delivery tracking pairs a rolling ETA window, four-stage progress, courier profile with masked call/chat, stacked-order detour notice, and drop-off proof with rating and tip.",
    },
    uber_eats: {
      app: "Uber Eats",
      url: "https://help.uber.com/",
      observation:
        "Live tracking surfaces an arrival countdown, stage progress, courier identity and contact shortcuts, merchant-delivered fallback, and optional post-delivery tip adjustment.",
    },
    shop: {
      app: "Shop",
      url: "https://help.shop.app/",
      observation:
        "A multi-merchant hub tracks orders across stores, shows carrier scan checkpoints and predicted dates, exposes tracking references, supports manual tracking import, and surfaces pickup codes.",
    },
    amazon: {
      app: "Amazon",
      url: "https://www.amazon.com/gp/help/customer/display.html",
      observation:
        "Parcel tracking starts with carrier milestones and discloses stop count and driver details on final approach, ending with delivery proof and self-service issue help.",
    },
    route_app: {
      app: "Route",
      url: "https://apps.apple.com/us/app/route-package-tracker/id1481227656",
      observation:
        "A cross-retailer hub summarizes active and arriving shipments at a glance and lets buyers switch between active parcel cards and past orders.",
    },
    hig: {
      app: "Apple HIG",
      url: flowDesignGuidance.hig,
      observation:
        "Keep stale updates, active handoffs, settled delivery proof, and cancellations visually and verbally distinct.",
    },
  },
  steps: {
    orders_hub: customer("list", "Orders", {
      summary: [
        ...alt(
          "Banner",
          "Pin an active delivery strip above past orders so the current ETA stays one tap away.",
          { tone: ["neutral"], media: ["icon"] },
          "uber_eats",
          "doordash",
        ),
        ...alt(
          "Stats",
          "Show active and arriving-today counts when buyers follow several shipments across merchants.",
          { arrange: ["grid"] },
          "shop",
          "route_app",
        ),
      ],
      collection: [
        ...alt(
          "List",
          "Group active orders above past orders with store name and live status badges.",
          { arrange: ["rows"], group: ["sections"], lead: ["none"], trail: ["badge"], detail: ["full"] },
          "doordash",
          "uber_eats",
          "shop",
          "amazon",
        ),
        ...alt(
          "Card",
          "Spotlight one active shipment when only a single tracked order is in flight.",
          { media: ["none"], detail: ["full"], emphasis: ["normal"] },
          "shop",
          "route_app",
        ),
      ],
      related: alt(
        "List",
        "Offer manual tracking-number import below the order list without crowding active orders.",
        { arrange: ["rows"], lead: ["none"], trail: ["chevron"] },
        "shop",
      ),
    }),
    add_tracking: customer(
      "form",
      "Add tracking number",
      {
        collection: alt(
          "Field",
          "Ask for one carrier tracking reference with a clear format hint.",
          { detail: ["full"] },
          "shop",
        ),
      },
      "Track parcel",
    ),
    order_placed: customer("detail", "Order placed", { summary: handoff, facts }),
    fulfillment_queue: fulfillment("list", "Fulfillment queue", {
      summary: alt(
        "Stats",
        "Summarize open and ready orders before listing individual fulfillment tickets.",
        { arrange: ["grid"] },
        "doordash",
        "shop",
      ),
      collection: [
        ...alt(
          "List",
          "Show open orders with elapsed wait badges and fulfillment mode so staff advance the next ticket quickly.",
          { arrange: ["rows"], lead: ["none"], trail: ["badge"], detail: ["full"] },
          "doordash",
          "uber_eats",
          "shop",
        ),
        ...alt(
          "Card",
          "Preview the top priority fulfillment ticket when staff work one active order at a time.",
          { media: ["none"], detail: ["full"] },
          "doordash",
          "shop",
        ),
      ],
    }),
    fulfillment_detail: fulfillment("detail", "Fulfill {reference}", {
      facts,
      related: itemizedRows,
      actions: alt(
        "Actions",
        "Offer stage advancement beside an explicit cannot-fulfill exception path.",
        { arrange: ["rows"] },
        "doordash",
        "uber_eats",
        "amazon",
      ),
    }),
    cancel_reason: fulfillment(
      "form",
      "Cannot fulfill order",
      {
        collection: [
          ...alt(
            "Choice",
            "Require an explicit reason such as item out of stock or store closed before cancelling.",
            { detail: ["full"] },
            "doordash",
            "uber_eats",
          ),
          ...alt(
            "Field",
            "Let staff enter a concise cancellation explanation when preset reasons do not fit.",
            { detail: ["full"] },
            "doordash",
            "amazon",
          ),
        ],
        facts,
      },
      "Cancel order",
    ),
    live_tracking: customer("tracker", "Track delivery", {
      facts,
      summary: etaSummary,
      highlight: trackerHighlight,
      context: alt(
        "Note",
        "Disclose stacked-order detours, merchant-delivered fallbacks, or the last-updated time in plain text.",
        { tone: ["warn"] },
        "doordash",
        "uber_eats",
      ),
      related: [
        ...alt(
          "Timeline",
          "List chronological carrier or fulfillment scan checkpoints when parcel progress matters.",
          { detail: ["full"] },
          "shop",
          "amazon",
        ),
        ...itemizedRows,
      ],
    }),
    live_tracking_contact: customer("tracker", "Track delivery", {
      facts,
      summary: etaSummary,
      highlight: trackerHighlight,
      context: alt(
        "Note",
        "Keep courier identity, vehicle details, or sent drop-off notes visible beside contact actions.",
        { tone: ["neutral"] },
        "doordash",
        "uber_eats",
      ),
      actions: alt(
        "Actions",
        "Provide masked message and call courier shortcuts in the thumb zone for handoff coordination.",
        { arrange: ["grid"] },
        "doordash",
        "uber_eats",
      ),
    }),
    contact_courier: customer(
      "form",
      "Message courier",
      {
        facts,
        collection: field,
      },
      "Send message",
    ),
    confirm_handoff: fulfillment(
      "detail",
      "Verify delivery",
      {
        facts,
      },
      "Confirm delivery",
    ),
    delivered: customer(
      "success",
      "Order delivered",
      {
        highlight: deliveredHighlight,
        facts: [
          ...alt(
            "HandoffReceipt",
            "Record settled delivery proof with reference, completion timestamp, and drop-off spot.",
            { detail: ["full"] },
            "doordash",
            "amazon",
            "hig",
          ),
          ...alt(
            "KeyValue",
            "List delivery timestamp, carrier reference, and drop-off location when a receipt card is not needed.",
            { arrange: ["rows"] },
            "amazon",
            "shop",
          ),
        ],
        related: itemizedRows,
      },
      undefined,
      "record_arrive",
    ),
    delivered_tip: customer(
      "success",
      "Order delivered",
      {
        highlight: deliveredHighlight,
        facts: handoff,
      },
      "Rate and tip",
      "record_arrive",
    ),
    rate_and_tip: customer(
      "form",
      "Rate and tip",
      {
        facts,
        // TipSelector is proposed for subtotal-calculated tip presets and custom amount entry (docs/flows/components/TipSelector.md). Until then use Chips or Choice.
        collection: [
          ...alt(
            "Chips",
            "Offer quick preset tip choices alongside No tip for compact post-delivery adjustment.",
            { lead: ["none"] },
            "doordash",
            "uber_eats",
          ),
          ...alt(
            "Choice",
            "Show preset tip percentages with their calculated currency amounts and No tip on separate rows.",
            { detail: ["full"] },
            "doordash",
            "uber_eats",
          ),
        ],
      },
      "Submit rating",
    ),
    rating_saved: customer(
      "success",
      "Rating saved",
      {
        highlight: alt(
          "Success",
          "Confirm the submitted rating and tip without altering the settled delivery proof.",
          { detail: ["full"] },
          "doordash",
          "uber_eats",
          "hig",
        ),
        facts: handoff,
      },
      undefined,
      "record_arrive",
    ),
  },
  states: {
    empty: {
      ...screen(
        "list",
        "Orders",
        {
          highlight: alt(
            "Empty",
            "Explain there are no active deliveries right now and offer an exit to add a tracking number.",
            {},
            "shop",
            "hig",
          ),
        },
        "Add tracking number",
      ),
      copy: {
        title: "Orders",
        primaryAction: "Add tracking number",
        empty: "No active deliveries right now.",
      },
    },
    waiting: {
      ...screen("detail", "Waiting for confirmation", {
        summary: handoff,
        facts,
      }),
      copy: {
        title: "Waiting for confirmation",
        waiting: "Waiting for {merchant} to confirm {reference}.",
      },
    },
    error: screen(
      "detail",
      "{error_title}",
      {
        summary: alt(
          "Banner",
          "Keep the last confirmed stage visible and explain the stale telemetry or failed update with a manual retry.",
          { tone: ["bad"] },
          "doordash",
          "hig",
        ),
        facts,
      },
      "{error_action}",
    ),
    refusal: screen("detail", "Order cancelled", {
      facts,
      context: alt(
        "Banner",
        "Replace active transit motion with the cancellation reason and refund or reorder path.",
        { tone: ["bad"] },
        "doordash",
        "uber_eats",
        "hig",
      ),
    }),
    success: screen(
      "success",
      "Order delivered",
      {
        highlight: deliveredHighlight,
        facts: handoff,
      },
      undefined,
      "record_arrive",
    ),
  },
  options: {
    courier_contact: {
      when: "Show courier identity and masked call or chat shortcuts when human handoff coordination prevents missed deliveries.",
      steps: ["live_tracking_contact", "contact_courier"],
    },
    post_delivery_tip: {
      when: "Offer courier rating and tip adjustment after delivery when tipping is tied to live service quality.",
      steps: ["delivered_tip", "rate_and_tip", "rating_saved"],
    },
    multi_order_hub: {
      when: "Allow manual tracking-number import when the hub aggregates orders across multiple stores and carriers.",
      steps: ["add_tracking"],
    },
  },
};
