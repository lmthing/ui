import { prompt } from "../../entry/flow-report_issue.generated";
import type { FlowBlueprint } from "./blueprint";
import { flowDesignGuidance, screenParts } from "./screens";

const { alt, step, facts, handoff, field, states, error, refusal, success } = screenParts(
  "github",
  "maintainx",
);
const reporter = step("reporter");
const resolver = step("resolver");
const queue = [
  ...alt(
    "List",
    "Use one-line rows and a status per report when a resolver triages several reports, like a work queue.",
    { arrange: ["rows"], trail: ["chevron"] },
    "jira",
  ),
  ...alt(
    "Card",
    "Show one report with location and a short description when context precedes triage, like an incident brief.",
    { media: ["none"], detail: ["full"] },
    "fixmystreet",
    "github",
  ),
];

export const reportIssue: FlowBlueprint<"report_issue"> = {
  ...prompt,
  id: "report_issue",
  title: "Report and resolve",
  roles: ["reporter", "resolver"],
  references: {
    maintainx: {
      app: "MaintainX",
      url: "https://www.getmaintainx.com/",
      observation: "Mobile work requests retain asset, reporter and issue metadata while awaiting triage.",
    },
    github: {
      app: "GitHub Issues",
      url: "https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-an-issue",
      observation:
        "An issue starts with a short title and fuller description; a template can ask for evidence up front.",
    },
    fixmystreet: {
      app: "FixMyStreet",
      url: "https://www.fixmystreet.com/faq",
      observation:
        "A report pins the problem's location, routes it to the responsible team and can receive updates.",
    },
    jira: {
      app: "Jira Service Management",
      url: "https://support.atlassian.com/jira-service-management-cloud/docs/see-the-requests-lists-from-your-customers-point-of-view/",
      observation: "Users can reopen their submitted requests with the latest statuses in the portal.",
    },
    material: {
      app: "Material 3",
      url: flowDesignGuidance.material,
      observation: "Keep the confirmation decision focused and make its consequences clear.",
    },
    hig: {
      app: "Apple HIG",
      url: flowDesignGuidance.hig,
      observation: "Use feedback to distinguish a submitted report from a verified fix.",
    },
  },
  steps: {
    describe: reporter("form", "Describe the issue", { collection: field }, "Continue"),
    add_context: reporter("form", "Add evidence", { collection: field }, "Review report"),
    submit: reporter("detail", "Review report", { facts }, "Send report"),
    reported: reporter("detail", "Issue reported", { summary: handoff, facts }, undefined, "record_arrive"),
    queue: resolver("list", "Reported issues", { collection: queue }),
    triage: resolver("detail", "Review issue", { facts }, "Start work"),
    finish: resolver("form", "Record the resolution", { collection: field, facts }, "Resolve and notify"),
    resolved: { role: "reporter", ...success("Issue resolved") },
  },
  states: states(
    "Reported issues",
    "No issues need triage.",
    "Awaiting triage",
    "{location}. Waiting for {resolver} to review.",
    error("Report not sent", "Review saved draft"),
    refusal("Report closed without a fix"),
    success("Issue resolved"),
    "Create a report",
  ),
  options: {
    with_evidence: {
      when: "Ask for location or evidence separately when the resolver needs it to find or verify the issue.",
      steps: ["add_context"],
    },
  },
};
