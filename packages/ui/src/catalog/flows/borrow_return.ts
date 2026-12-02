import { prompt } from "../../entry/flow-borrow_return.generated";
import type { FlowBlueprint } from "./blueprint";
import { flowDesignGuidance, screenParts } from "./screens";

const { alt, step, facts, handoff, states, error, refusal, success } = screenParts("myturn");
const borrower = step("borrower");
const lender = step("lender");
const items = [
  ...alt(
    "List",
    "Use rows to scan comparable, loanable items; include availability or pickup location for each.",
    { arrange: ["rows"], lead: ["none"], trail: ["chevron"] },
    "myturn_reserve",
    "cheqroom",
  ),
  ...alt(
    "Card",
    "Use a single item preview when one requested item is in scope and its pickup details distinguish it.",
    { media: ["none"], detail: ["full"] },
    "myturn",
  ),
];
const instructions = alt(
  "Note",
  "Show a short, item-specific preparation or inspection instruction next to the record.",
  { tone: ["neutral"] },
  "myturn_prompts",
);
// LoanReconciliation is proposed for scan-to-record matching. Until then show the expected items as List rows.
const expected = alt(
  "List",
  "Show the expected item IDs, accessory or kit membership and any part still outstanding.",
  { arrange: ["rows"], lead: ["none"], trail: ["none"] },
  "myturn",
  "cheqroom_return",
);
const conditionActions = alt(
  "Actions",
  "Offer a separate path for an item needing attention; use sentence labels, not only status colours.",
  { arrange: ["rows"] },
  "cheqroom_return",
  "turo_damage",
);
const conditionNote = alt(
  "Field",
  "Label a short observation, such as which part was damaged; use it when the observation is not yet recorded.",
  { detail: ["full"] },
  "cheqroom_return",
);
const hold = alt(
  "Note",
  "Say the item has been received but remains unavailable; use the last verified condition and next owner.",
  { tone: ["warn"] },
  "cheqroom_return",
  "turo_damage",
);
const returned = success("Return recorded");

export const borrowReturn: FlowBlueprint<"borrow_return"> = {
  ...prompt,
  id: "borrow_return",
  title: "Borrow and return",
  roles: ["borrower", "lender"],
  references: {
    myturn: {
      app: "myTurn",
      url: "https://support.myturn.com/hc/en-us/articles/205664728-Managing-Reservations-and-Building-Orders",
      observation: "A lender gathers the exact copy, marks it ready and checks it out separately at pickup.",
    },
    myturn_reserve: {
      app: "myTurn",
      url: "https://support.myturn.com/hc/en-us/articles/212531058-Reserving-items",
      observation: "Members browse tools, choose dates and review the requested items before submitting.",
    },
    myturn_prompts: {
      app: "myTurn",
      url: "https://support.myturn.com/hc/en-us/articles/49457232165645-Admin-Check-In-and-Out-Reminders-Prompts",
      observation: "Per-item reminders distinguish what to check at pickup from what to inspect on return.",
    },
    cheqroom: {
      app: "Cheqroom",
      url: "https://knowledge.cheqroom.com/helpcenter/how-to-create-and-manage-check-outs-and-check-ins",
      observation: "Eligible reservations can skip staging and convert at pickup; an open loan is separate.",
    },
    cheqroom_return: {
      app: "Cheqroom",
      url: "https://knowledge.cheqroom.com/helpcenter/quick-check-in",
      observation:
        "Returned units are matched to an open loan; staff can flag an item or leave other units out.",
    },
    turo_return: {
      app: "Turo",
      url: "https://help.turo.com/en_us/returning-a-vehicle-and-checking-out-SymM4ExE9",
      observation:
        "A guest follows return instructions and documents the vehicle and drop-off before ending the trip.",
    },
    turo_damage: {
      app: "Turo",
      url: "https://help.turo.com/en_us/how-to-report-damage-hosts-Bk7aIWhHi",
      observation:
        "The host reviews condition evidence after return and unsafe vehicles are kept out of booking.",
    },
    hig: {
      app: "Apple HIG",
      url: flowDesignGuidance.hig,
      observation: "Make waiting, recorded outcomes and recoverable failures distinguishable in text.",
    },
  },
  steps: {
    browse: borrower("list", "Browse loan items", { collection: items }),
    reserve: borrower("detail", "Reserve {item}", { facts }, "Reserve item"),
    reserved: borrower("detail", "Reservation saved", { summary: handoff, facts }),
    prepare: lender(
      "detail",
      "Prepare reservation",
      { summary: instructions, facts, related: expected },
      "Mark ready",
    ),
    ready: borrower("detail", "Ready for pickup", { summary: handoff, facts }),
    hand_out: lender("detail", "Hand out {item}", { facts, related: expected }, "Record hand-out"),
    on_loan: borrower("detail", "On loan", { summary: handoff, facts }, undefined, "record_arrive"),
    on_loan_drop_off: borrower(
      "detail",
      "On loan",
      { summary: handoff, facts },
      "Document drop-off",
      "record_arrive",
    ),
    drop_off: borrower(
      "form",
      "Document drop-off",
      {
        collection: alt(
          "Field",
          "Record the verified drop-off location or attach evidence supported by the host.",
          { detail: ["full"] },
          "turo_return",
        ),
        facts,
      },
      "Send drop-off details",
    ),
    drop_off_sent: borrower("detail", "Drop-off sent", { summary: handoff, facts }),
    check_in: lender("detail", "Check in {item}", { facts, related: expected }, "Inspect return"),
    partial_check_in: lender(
      "detail",
      "Check in part of loan",
      { facts, related: expected },
      "Record partial return",
    ),
    partial_received: borrower("detail", "Part of loan returned", { summary: handoff, facts }),
    condition: lender("detail", "Check return condition", {
      facts,
      highlight: alt(
        "Card",
        "Preview the outbound unit and its baseline condition; make clear that no return has been recorded yet.",
        { media: ["none"], detail: ["full"] },
        "myturn_prompts",
        "turo_damage",
      ),
      actions: conditionActions,
    }),
    flag_damage: lender(
      "form",
      "Record return damage",
      { collection: conditionNote, facts },
      "Check in and hold",
    ),
    returned: { role: "borrower", ...returned },
    damage_held: borrower(
      "detail",
      "Returned with damage",
      { summary: handoff, facts, context: hold },
      undefined,
      "record_arrive",
    ),
    review_damage: lender("detail", "Review return damage", { facts, context: hold }, "Keep out for repair"),
    damage_reviewed: { role: "borrower", ...success("Damage review recorded") },
  },
  states: states(
    "Loan items",
    "No items are available to borrow.",
    "Reserved, not ready",
    "{item} is reserved. {lender} will let you know when it is ready.",
    error("{error_title}", "Review details"),
    refusal("Item not handed out"),
    returned,
    "Browse items",
  ),
  options: {
    custody_only: {
      when: "Reserve, prepare, hand out and verify check-in without fee or damage review. Keep the return receipt and damage hand-off; omit review_damage and damage_reviewed so a free job decides fees.",
      steps: [
        "browse",
        "reserve",
        "reserved",
        "prepare",
        "ready",
        "hand_out",
        "on_loan",
        "check_in",
        "condition",
        "flag_damage",
        "damage_held",
        "returned",
      ],
    },
    direct_handoff: {
      when: "Skip preparation and the ready notice when the exact item can be verified at an attended pickup.",
      steps: ["hand_out"],
    },
    documented_drop_off: {
      when: "Let the borrower submit a designated drop-off location or evidence when no lender is present; keep check-in pending until verified.",
      steps: ["on_loan_drop_off", "drop_off", "drop_off_sent"],
    },
    partial_return: {
      when: "Record the units actually received if the loan contains independently returnable units; keep the other units owing.",
      steps: ["partial_check_in", "partial_received"],
    },
  },
};
