import { prompt } from "../../entry/flow-pay_receipt.generated";
import type { FlowBlueprint } from "./blueprint";
import { flowDesignGuidance, screenParts } from "./screens";

const { alt, screen, step, facts, handoff, field, states, error, refusal } = screenParts("stripe");
const payer = step("payer");
const payee = step("payee");

const reviewSummary = alt(
  "Card",
  "Show the total due, payee, and masked payment method above the breakdown for quick verification before paying.",
  { emphasis: ["hero", "normal"], media: ["icon", "none"], detail: ["full"] },
  "stripe",
  "apple_pay",
  "cash_app",
);
const paymentFacts = alt(
  "KeyValue",
  "Keep the reference, counterparty, masked method (network and last four digits), and timestamp in aligned rows.",
  { arrange: ["rows", "grid"], lead: ["none", "icon"] },
  "stripe",
  "apple_pay",
  "cash_app",
  "venmo",
);
const itemizedLines = alt(
  "List",
  "Use rows with trailing amounts for commercial purchases that itemize subtotal, tax, tip, or fees.",
  { arrange: ["rows"], lead: ["none"], trail: ["value"] },
  "stripe",
  "apple_pay",
  "square",
);
const confirmedHighlight = [
  ...alt(
    "Success",
    "Use a confirmation hero right after authorization to give immediate visual closure and receipt assurance.",
    { detail: ["full"] },
    "stripe",
    "cash_app",
    "venmo",
  ),
  ...alt(
    "Card",
    "Use a settled summary card when the confirmation screen prioritizes dense transaction context over a hero checkmark.",
    { emphasis: ["hero", "normal"], media: ["icon", "none"], detail: ["full"], tone: ["good", "neutral"] },
    "apple_pay",
    "stripe",
  ),
];
const settledReceipt = [
  ...handoff,
  ...alt(
    "KeyValue",
    "Use key-value rows when the confirmation screen only needs flat settled facts without a hand-off card.",
    { arrange: ["rows"], lead: ["none", "icon"] },
    "stripe",
    "cash_app",
    "venmo",
  ),
];
const confirmedScreen = screen(
  "success",
  "Payment confirmed",
  { highlight: confirmedHighlight, facts: settledReceipt },
  "View receipt",
  "record_arrive",
);
const refundedScreen = screen(
  "success",
  "Refund recorded",
  {
    highlight: alt(
      "Success",
      "Confirm the refund amount and destination card while keeping the original payment reference visible.",
      { detail: ["full"] },
      "square",
      "stripe",
      "apple_pay",
    ),
    facts: handoff,
  },
  undefined,
  "record_arrive",
);

export const payReceipt: FlowBlueprint<"pay_receipt"> = {
  ...prompt,
  id: "pay_receipt",
  title: "Pay and receipt",
  roles: ["payer", "payee"],
  references: {
    stripe: {
      app: "Stripe Checkout",
      url: "https://docs.stripe.com/payments/checkout/custom-success-page",
      observation:
        "Checkout separates review from a verified confirmation hero, transaction summary with masked last-4 card and reference ID, and line items.",
    },
    apple_pay: {
      app: "Apple Pay",
      url: "https://developer.apple.com/design/human-interface-guidelines/apple-pay",
      observation:
        "Authorization sheets pair merchant context, masked card last-4, and line items, while saved transaction details offer dispute and receipt actions.",
    },
    cash_app: {
      app: "Cash App",
      url: "https://cash.app/help",
      observation:
        "Peer payments show a flat amount and counterparty confirmation, distinct pending holds, and a concise activity record.",
    },
    venmo: {
      app: "Venmo",
      url: "https://help.venmo.com/",
      observation:
        "Peer-to-peer receipts pair a personal memo and audience setting with funding source and status details.",
    },
    square: {
      app: "Square",
      url: "https://squareup.com/help",
      observation:
        "In-person checkouts add preset or custom tipping, post-tap receipt delivery choices, and merchant ledger actions like resend and refund.",
    },
    hig: {
      app: "Apple HIG",
      url: flowDesignGuidance.hig,
      observation:
        "Distinguish uncertain processing or network errors from declined methods and settled confirmation so users never double-pay.",
    },
  },
  steps: {
    charge: payer(
      "detail",
      "Payment summary",
      {
        facts: paymentFacts,
        collection: [
          ...itemizedLines,
          ...alt(
            "Card",
            "Use a single flat summary card for peer-to-peer transfers where line-item rows add friction.",
            { emphasis: ["hero", "normal"], media: ["none", "icon"], detail: ["full"] },
            "cash_app",
            "venmo",
          ),
        ],
      },
      "Continue",
    ),
    select_tip: payer(
      "form",
      "Add a tip",
      {
        // TipSelector (docs/flows/components/TipSelector.md) is proposed for subtotal-calculated tip presets, inline custom entry, and No tip. Until then use Chips or Choice for presets and Field for a custom tip.
        collection: [
          ...alt(
            "Chips",
            "Use single-choice chips for quick percentage presets and No tip above the primary action.",
            { lead: ["none"] },
            "square",
          ),
          ...alt(
            "Choice",
            "Use radio rows when each tip option needs a secondary line showing the resulting total.",
            { detail: ["full"] },
            "square",
          ),
        ],
        related: alt(
          "List",
          "Keep custom tip entry separate below preset percentages so standard taps stay fast.",
          { arrange: ["rows"], lead: ["none"], trail: ["chevron"] },
          "square",
        ),
      },
      "Continue to review",
    ),
    custom_tip: payer("form", "Custom tip", { collection: field }, "Apply tip"),
    add_memo: payer(
      "form",
      "Add a note",
      {
        collection: field,
        facts: alt(
          "KeyValue",
          "Keep recipient and visibility clear alongside a peer-to-peer payment memo.",
          { arrange: ["rows"] },
          "venmo",
        ),
      },
      "Review payment",
    ),
    review: payer(
      "detail",
      "Review & pay",
      {
        highlight: reviewSummary,
        facts: paymentFacts,
      },
      "Pay {total}",
    ),
    pending: payer("detail", "Payment pending", {
      summary: handoff,
      facts: paymentFacts,
      context: alt(
        "Note",
        "Warn when a hold or bank transfer is still clearing and state that the final settled amount or timing may update.",
        { tone: ["warn"] },
        "apple_pay",
        "cash_app",
        "hig",
      ),
    }),
    confirmed: { role: "payer", ...confirmedScreen },
    delivery_choice: payer(
      "form",
      "Receipt delivery",
      {
        summary: alt(
          "Note",
          "Show which contact destination receives the receipt without blocking access to the payment record.",
          { tone: ["neutral"] },
          "square",
        ),
        collection: [
          ...alt(
            "Choice",
            "Use radio rows when each receipt delivery channel includes masked destination details.",
            { detail: ["full"] },
            "square",
          ),
          ...alt(
            "Chips",
            "Use compact choice chips for fast POS selection between Email, Text, and No receipt.",
            { lead: ["none"] },
            "square",
          ),
        ],
      },
      "Save delivery choice",
    ),
    delivery_saved: payer(
      "detail",
      "Receipt sent",
      {
        summary: handoff,
        facts: paymentFacts,
        context: alt(
          "Note",
          "Confirm the selected delivery channel and masked destination so the payer can verify where it went.",
          { tone: ["neutral"] },
          "square",
        ),
      },
      "View receipt",
      "record_arrive",
    ),
    receipt_detail: payer("detail", "Receipt", {
      facts: paymentFacts,
      related: [
        ...itemizedLines,
        ...alt(
          "FileList",
          "Use downloadable file rows when the merchant provides an archived PDF receipt.",
          { detail: ["full", "brief"] },
          "stripe",
          "square",
        ),
        ...alt(
          "Timeline",
          "Use a chronological timeline when authorization, capture, and refund milestones matter.",
          { detail: ["full", "brief"] },
          "apple_pay",
          "stripe",
        ),
      ],
      actions: alt(
        "Actions",
        "Group archival sharing and issue reporting side by side below the settled receipt metadata.",
        { arrange: ["grid", "rows"] },
        "apple_pay",
        "stripe",
        "cash_app",
      ),
    }),
    receipt_shared: payer("detail", "Receipt shared", {
      summary: handoff,
      facts: paymentFacts,
      context: alt(
        "Note",
        "Confirm the receipt reference stays unchanged and never exposes full card numbers.",
        { tone: ["neutral"] },
        "stripe",
        "apple_pay",
      ),
    }),
    dispute: payer("form", "Report a payment issue", { collection: field, facts }, "Submit issue"),
    dispute_sent: payer("detail", "Issue submitted", {
      summary: handoff,
      facts: paymentFacts,
      context: alt(
        "Note",
        "Explain that the original charge record remains preserved while the payee or issuer reviews the issue.",
        { tone: ["neutral"] },
        "apple_pay",
        "hig",
      ),
    }),
    ledger: payee(
      "list",
      "Payments",
      {
        summary: alt(
          "Stats",
          "Summarize collected and pending totals above the payee ledger without replacing row-level status.",
          { arrange: ["grid", "rows"] },
          "square",
          "stripe",
        ),
        collection: [
          ...alt(
            "List",
            "Use scannable rows with payer, amount, and settlement status when a payee tracks multiple payments.",
            { arrange: ["rows"], lead: ["none", "icon"], trail: ["chevron", "none"] },
            "square",
            "cash_app",
            "venmo",
          ),
          ...alt(
            "Card",
            "Spotlight one payment record when only a single recent payment or invoice is in view.",
            { media: ["none"], detail: ["full"] },
            "square",
            "stripe",
          ),
        ],
      },
      undefined,
      "count_up",
    ),
    payee_detail: payee("detail", "Payment {reference}", {
      facts,
      related: itemizedLines,
      actions: alt(
        "Actions",
        "Offer explicit settlement or receipt follow-up actions (resend, mark paid, or refund) below the payment facts.",
        { arrange: ["grid", "rows"] },
        "square",
        "stripe",
      ),
    }),
    receipt_resent: payee(
      "detail",
      "Receipt resent",
      {
        summary: handoff,
        facts: paymentFacts,
        context: alt(
          "Note",
          "Confirm a copy of the current settled receipt was sent without altering the payment record.",
          { tone: ["neutral"] },
          "square",
          "stripe",
        ),
      },
      undefined,
      "record_arrive",
    ),
    refund_review: payee(
      "detail",
      "Review refund",
      {
        facts,
        context: alt(
          "Note",
          "Show the refund destination card and preserve the original payment record before committing.",
          { tone: ["warn"] },
          "square",
          "stripe",
        ),
      },
      "Issue refund",
    ),
    refunded: { role: "payer", ...refundedScreen },
  },
  states: {
    ...states(
      "Receipts",
      "No receipts yet.",
      "Payment pending",
      "Pending — final amount may update when settled.",
      error("{error_title}", "Check payment status"),
      refusal("Payment declined"),
      confirmedScreen,
      "Start a payment",
    ),
    waiting: {
      ...screen("detail", "Payment pending", {
        summary: handoff,
        facts: paymentFacts,
        context: alt(
          "Note",
          "Warn when a hold or bank transfer is still clearing and state that the final settled amount or timing may update.",
          { tone: ["warn"] },
          "apple_pay",
          "cash_app",
          "hig",
        ),
      }),
      copy: {
        title: "Payment pending",
        waiting: "Pending — final amount may update when settled.",
      },
    },
  },
  options: {
    tipping: {
      when: "Add a pre-payment tip step for hospitality, delivery, or service checkouts where gratuity applies.",
      steps: ["select_tip", "custom_tip"],
    },
    social_memo: {
      when: "Include a personal note and audience visibility step for peer-to-peer transfers.",
      steps: ["add_memo"],
    },
    receipt_delivery: {
      when: "Offer an explicit Email, Text, or No receipt picker after payment for POS or guest checkouts.",
      steps: ["delivery_choice", "delivery_saved"],
    },
  },
};
