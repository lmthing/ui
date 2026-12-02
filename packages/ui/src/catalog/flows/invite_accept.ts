import { prompt } from "../../entry/flow-invite_accept.generated";
import type { FlowBlueprint } from "./blueprint";
import { flowDesignGuidance, screenParts } from "./screens";

const { alt, screen, step, facts, handoff } = screenParts("slack_invite", "notion");
const inviter = step("inviter");
const invitee = step("invitee");

const workspaceSummary = [
  ...alt(
    "Stats",
    "Show active member, guest, and open-seat counts when workspace plans bill per seat.",
    { arrange: ["grid", "rows"] },
    "notion",
    "linear",
    "figma",
  ),
  ...alt(
    "Banner",
    "Surface workspace invite policy or admin-approval rules before anyone drafts an invite.",
    { tone: ["neutral"] },
    "slack_invite",
    "figma",
    "linear",
  ),
];

const directory = [
  ...alt(
    "List",
    "Group active members and pending invitations in scannable rows with role badges.",
    { arrange: ["rows"], group: ["sections"], lead: ["none"], trail: ["badge"] },
    "slack_invite",
    "notion",
    "linear",
    "apple_family",
  ),
  ...alt(
    "Card",
    "Spotlight the single workspace or family group card when membership is uniform and small.",
    { media: ["none"], detail: ["full"] },
    "apple_family",
    "notion",
  ),
];

const recipientEntry = [
  ...alt(
    "Field",
    "Collect one or more specific invitee email addresses when access is audited per person.",
    { detail: ["full"] },
    "slack_invite",
    "notion",
    "linear",
    "figma",
  ),
  ...alt(
    "Chips",
    "Offer quick contact or share-channel picks when inviting from known contacts or OS sheets.",
    { lead: ["none"] },
    "slack_invite",
    "figma",
    "apple_family",
  ),
];

// InviteLinkBar is proposed in docs/flows/components/InviteLinkBar.md for copy, scope, expiry, and rotate/revoke controls. Until then show shareable link scope and expiry in Note or Banner.
const linkOrBillingContext = [
  ...alt(
    "Note",
    "Show shareable invite link scope and expiry policy when workspace settings allow link invites.",
    { tone: ["neutral"] },
    "slack_invite",
    "notion",
    "figma",
    "linear",
  ),
  ...alt(
    "Banner",
    "Warn before sending when inviting a paid member seat or auto-promoting a verified domain.",
    { tone: ["warn"] },
    "notion",
    "figma",
  ),
];

const rolePicker = [
  ...alt(
    "Choice",
    "Use radio rows with explanations when roles or permissions carry different billing or access.",
    { detail: ["full"] },
    "notion",
    "figma",
    "slack_invite",
  ),
  ...alt(
    "Chips",
    "Use short role chips when there are two to four self-explanatory member levels.",
    { lead: ["none"] },
    "linear",
    "apple_family",
  ),
];

const invitePreviewCard = alt(
  "Card",
  "Preview who invited you, the workspace or resource name, and the assigned access before acting.",
  { emphasis: ["hero", "normal"], media: ["none"], detail: ["full"] },
  "figma",
  "apple_family",
);

// VerificationCode is proposed in docs/flows/components/VerificationCode.md for segmented OTP slots, destination line, and resend cooldown. Until then use Field (kind: "code").
const verificationGate = [
  ...alt(
    "Field",
    "Collect a one-time verification code sent to the invited email or nearby device.",
    { detail: ["full"] },
    "slack_join",
    "notion",
    "apple_family_mac",
  ),
  ...alt(
    "Choice",
    "Offer sign-in provider choices (email code, social SSO, or enterprise SAML) when unauthenticated.",
    { detail: ["full"] },
    "slack_join",
    "linear",
    "apple_family",
  ),
];

const onboardingInput = [
  ...alt(
    "Field",
    "Ask first-time invitees for a minimal display name before entering the workspace.",
    { detail: ["full"] },
    "slack_join",
    "notion",
  ),
  ...alt(
    "Choice",
    "Offer shared-service opt-ins or default channel picks for consumer groups and teams.",
    { detail: ["full"] },
    "apple_family",
    "slack_join",
  ),
];

const decisionActions = (when: string, ...refs: string[]) =>
  alt("Actions", when, { arrange: ["grid", "rows"] }, ...refs);

const joinedOutcome = {
  highlight: alt(
    "Success",
    "Confirm membership only after verification and any required admin approval have settled.",
    { detail: ["full"] },
    "slack_join",
    "apple_family",
    "hig",
  ),
  facts: handoff,
};

const waitingReceipt = {
  facts,
  summary: handoff,
};

export const inviteAccept: FlowBlueprint<"invite_accept"> = {
  ...prompt,
  id: "invite_accept",
  title: "Invite and accept",
  roles: ["inviter", "invitee"],
  references: {
    slack_invite: {
      app: "Slack",
      url: "https://slack.com/help/articles/201330256-Invite-new-members-to-your-workspace",
      observation:
        "Inviters send email invites or a 30-day link with role and channel defaults, or route to admin approval.",
    },
    slack_join: {
      app: "Slack",
      url: "https://slack.com/help/articles/212675257-Join-a-Slack-workspace",
      observation:
        "Invitees confirm the invited email via one-time code or SSO, enter their name, and land in default channels.",
    },
    notion: {
      app: "Notion",
      url: "https://www.notion.com/help/guides/who-should-be-a-workspace-member-who-should-be-a-guest",
      observation:
        "Separates workspace-wide paid members from page-scoped guests and warns on verified-domain auto-promotion.",
    },
    figma: {
      app: "Figma",
      url: "https://help.figma.com/hc/en-us/articles/1500008023902-Accept-invitations",
      observation:
        "Supports email links, explicit Accept/Decline notification previews, view/edit scope, and Enterprise approval holds.",
    },
    linear: {
      app: "Linear",
      url: "https://linear.app/docs/invite-members",
      observation:
        "Supports batch email invites with role and default team assignment, plus SSO and admin-only invite toggles.",
    },
    apple_family: {
      app: "Apple Family Sharing",
      url: "https://support.apple.com/en-us/108380",
      observation:
        "Organizers invite via contacts or share channels; invitees preview shared benefits, accept or decline, and opt in.",
    },
    apple_family_mac: {
      app: "Apple Family Sharing",
      url: "https://support.apple.com/en-ie/guide/mac-help/mh2fd47a0f16/mac",
      observation:
        "Supports pending invite management, in-person verification codes, and single-group eligibility checks.",
    },
    hig: {
      app: "Apple HIG",
      url: flowDesignGuidance.hig,
      observation:
        "Make pending states, verified outcomes, and recoverable account or link errors distinguishable in copy.",
    },
    material: {
      app: "Material 3",
      url: flowDesignGuidance.material,
      observation: "Keep accept, decline, and admin approval choices clear and separate from summary facts.",
    },
  },
  steps: {
    people: inviter(
      "list",
      "People & access",
      { summary: workspaceSummary, collection: directory },
      "Invite people",
    ),
    compose: inviter(
      "form",
      "Invite to {workspace}",
      { collection: recipientEntry, context: linkOrBillingContext },
      "Continue",
    ),
    choose_role: inviter(
      "form",
      "Choose role",
      {
        collection: rolePicker,
        related: alt(
          "List",
          "Show default channels, teams, or resources assigned automatically on join.",
          { arrange: ["rows"], lead: ["none"], trail: ["badge"] },
          "slack_invite",
          "linear",
        ),
      },
      "Review invite",
    ),
    choose_scope: inviter(
      "form",
      "Choose access scope",
      {
        collection: alt(
          "Choice",
          "Separate workspace-wide membership from single-project or file-scoped guest access.",
          { detail: ["full"] },
          "notion",
          "figma",
          "slack_invite",
        ),
        context: alt(
          "Banner",
          "Warn if a verified domain or workspace policy promotes a guest to a paid seat.",
          { tone: ["warn"] },
          "notion",
          "figma",
        ),
      },
      "Review invite",
    ),
    review_invite: inviter(
      "detail",
      "Review invitation",
      {
        facts,
        context: alt(
          "Note",
          "State seat impact, expiry window, or whether an admin must approve before delivery.",
          { tone: ["neutral"] },
          "slack_invite",
          "linear",
        ),
      },
      "Send invite",
    ),
    invite_sent: inviter(
      "detail",
      "Invitation sent",
      {
        summary: handoff,
        facts,
      },
      undefined,
      "record_arrive",
    ),
    manage_pending: inviter("detail", "Pending invitation", {
      facts,
      actions: decisionActions(
        "Offer explicit Resend and Revoke actions on a pending invitation.",
        "slack_invite",
        "linear",
        "apple_family_mac",
      ),
    }),
    invite_landing: {
      role: "invitee",
      kind: "detail",
      slots: {
        header: [
          ...alt(
            "Header",
            "Use quiet app chrome when the invitation preview card carries the main invitation context.",
            { emphasis: ["quiet", "normal"], detail: ["brief", "full"] },
            "slack_join",
            "notion",
          ),
          ...alt(
            "Hero",
            "Lead with workspace or group identity and inviter attribution on standalone invite links.",
            { emphasis: ["normal"], media: ["none"], detail: ["full"] },
            "slack_join",
            "notion",
            "apple_family",
          ),
        ],
        highlight: invitePreviewCard,
        facts: alt(
          "KeyValue",
          "Show assigned role, access scope, and the invited email address before sign-in.",
          { arrange: ["rows"] },
          "notion",
          "figma",
        ),
        actions: alt(
          "Button",
          "Use one primary action to begin verification and join; avoid auto-joining before confirmation.",
          { emphasis: ["normal"] },
          "slack_join",
          "notion",
        ),
      },
      copy: { title: "Join {workspace}", primaryAction: "Continue to join" },
    },
    preview_decision: invitee("detail", "Accept invitation", {
      highlight: invitePreviewCard,
      facts: alt(
        "KeyValue",
        "Show who invited you, the role, and shared access scope beside Accept and Decline.",
        { arrange: ["rows"] },
        "figma",
        "apple_family",
      ),
      actions: decisionActions(
        "Present Accept and Decline together when joining adds shared commitments or workspace clutter.",
        "figma",
        "apple_family",
        "material",
      ),
    }),
    declined: inviter("detail", "Invitation declined", {
      facts,
      context: alt(
        "Note",
        "Record a quiet declined state for the inviter without creating residual access or an error.",
        { tone: ["neutral"] },
        "figma",
        "apple_family",
        "hig",
      ),
    }),
    verify_identity: invitee(
      "verify",
      "Verify your email",
      { facts, collection: verificationGate },
      "Verify code",
    ),
    quick_setup: invitee("onboarding", "Finish setup", { collection: onboardingInput }, "Join workspace"),
    awaiting_approval: invitee(
      "detail",
      "Awaiting admin approval",
      {
        summary: handoff,
        facts,
        context: alt(
          "Note",
          "Explain that an admin must approve external guest access before the workspace opens.",
          { tone: ["warn"] },
          "slack_invite",
          "figma",
        ),
      },
      undefined,
      "record_arrive",
    ),
    admin_review: inviter("detail", "Review access request", {
      facts: alt(
        "KeyValue",
        "Show requester email, target scope, and inviter attribution before admin sign-off.",
        { arrange: ["rows"] },
        "slack_invite",
        "figma",
      ),
      actions: decisionActions(
        "Give workspace admins explicit Approve and Deny choices on pending access requests.",
        "slack_invite",
        "figma",
        "material",
      ),
    }),
    approval_denied: invitee("detail", "Access request denied", {
      facts,
      context: alt(
        "Note",
        "Explain calmly that admin approval was not granted and no workspace access was opened.",
        { tone: ["neutral"] },
        "slack_invite",
        "figma",
        "hig",
      ),
    }),
    joined: invitee("success", "Joined {workspace}", joinedOutcome, undefined, "record_arrive"),
  },
  states: {
    empty: {
      ...screen(
        "list",
        "People & access",
        {
          highlight: alt(
            "Empty",
            "Prompt the founder or organizer to invite teammates by email or link when alone.",
            { detail: ["full"] },
            "slack_invite",
            "hig",
          ),
        },
        "Invite people",
      ),
      copy: {
        title: "People & access",
        primaryAction: "Invite people",
        empty: "No pending invites in {workspace}.",
      },
    },
    waiting: {
      ...screen("detail", "Awaiting response", waitingReceipt, undefined, "record_arrive"),
      copy: {
        title: "Awaiting response",
        waiting: "Sent to {invitee_email} as {role}. Expires in {expiry}.",
      },
    },
    error: screen(
      "detail",
      "{error_title}",
      {
        facts,
        context: alt(
          "Banner",
          "Explain an expired link, invalid email, wrong-account mismatch, or bad code with one clear recovery step.",
          { tone: ["bad"] },
          "slack_join",
          "figma",
          "hig",
        ),
      },
      "{error_action}",
    ),
    refusal: screen("detail", "Invitation not accepted", {
      facts,
      context: alt(
        "Note",
        "Explain a revoked invite, explicit decline, or group/region eligibility block without offering a blind retry.",
        { tone: ["neutral"] },
        "figma",
        "apple_family_mac",
        "hig",
      ),
    }),
    success: screen("success", "Joined {workspace}", joinedOutcome, undefined, "record_arrive"),
  },
  options: {
    resource_scoped_guest: {
      when: "Choose between workspace-wide member access and single-resource guest access before sending.",
      steps: ["choose_scope"],
    },
    explicit_accept_decline: {
      when: "Show an explicit Accept and Decline preview card instead of advancing straight to sign-in on link open.",
      steps: ["preview_decision", "declined"],
    },
    admin_approval: {
      when: "Hold external guest or member acceptance in an admin approval queue before granting workspace access.",
      steps: ["awaiting_approval", "admin_review", "approval_denied"],
    },
  },
};
