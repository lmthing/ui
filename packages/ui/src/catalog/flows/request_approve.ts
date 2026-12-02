import { prompt } from "../../entry/flow-request_approve.generated";
import type { FlowBlueprint } from "./blueprint";
import { flowDesignGuidance, screenParts } from "./screens";

const { alt, step, facts, handoff, field, states, error, refusal, success } = screenParts("jira");
const requester = step("requester");
const approver = step("approver");
const queue = [
  ...alt(
    "List",
    "Use scannable one-line rows for several actionable requests, like an inbox.",
    { arrange: ["rows"], trail: ["chevron"] },
    "power_automate",
  ),
  ...alt(
    "Card",
    "Spotlight one request that needs attention and has enough decision context to preview, like a host's itinerary.",
    { media: ["none"], detail: ["full"] },
    "airbnb",
  ),
];
const decisions = alt(
  "Actions",
  "For a two-way reviewer decision, show separate actions after the facts; don't use a dialog as a queue.",
  { arrange: ["grid"] },
  "jira",
  "material",
);

export const requestApprove: FlowBlueprint<"request_approve"> = {
  ...prompt,
  id: "request_approve",
  title: "Request and approve",
  roles: ["requester", "approver"],
  references: {
    jira: {
      app: "Jira Service Management",
      url: "https://support.atlassian.com/jira-service-management-cloud/docs/what-are-approvals/",
      observation: "A service request remains at its approval stage until a named reviewer makes a decision.",
    },
    power_automate: {
      app: "Power Automate",
      url: "https://learn.microsoft.com/en-us/power-automate/approve-reject-requests",
      observation: "Reviewers open pending approval records from a list before responding.",
    },
    airbnb: {
      app: "Airbnb",
      url: "https://www.airbnb.com/resources/hosting-homes/a/reservations-redesigned-765",
      observation: "The host can open a request with guest and stay details already in view before deciding.",
    },
    material: {
      app: "Material 3",
      url: flowDesignGuidance.material,
      observation: "Use a focused confirmation for a decision that requires deliberate commitment.",
    },
    hig: {
      app: "Apple HIG",
      url: flowDesignGuidance.hig,
      observation: "Separate the feedback for making a request from the feedback for its settled result.",
    },
  },
  steps: {
    draft: requester("form", "New request", { collection: field }, "Send request"),
    pending: requester("detail", "Awaiting approval", { summary: handoff, facts }),
    inbox: approver("list", "Approval inbox", { collection: queue }),
    review: approver("detail", "Review {request}", { facts, actions: decisions }, "Approve request"),
    approve: approver(
      "detail",
      "Confirm approval",
      {
        facts,
        context: alt("Note", "Before committing a consequential approval, explain what the request permits."),
      },
      "Approve request",
    ),
    reason: approver("form", "Reason for declining", { facts, collection: field }, "Send decision"),
    approved: { role: "requester", ...success("Request approved") },
    rejected: { role: "requester", ...refusal("Request declined") },
  },
  states: states(
    "Approval inbox",
    "No requests need approval.",
    "Awaiting approval",
    "{approver} hasn't decided on {reference} yet.",
    error("Decision not saved", "Review latest request"),
    refusal("Request declined"),
    success("Request approved"),
    "New request",
  ),
  options: {
    confirm_approval: {
      when: "Confirm separately if approval commits an irreversible or costly change.",
      steps: ["approve"],
    },
    require_reason: {
      when: "Ask for an explanation before sending a decline when the recipient needs to act on it.",
      steps: ["reason"],
    },
  },
};
