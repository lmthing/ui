import {
  actions,
  banner,
  facts,
  field,
  note,
  receipt,
  result,
  type FlowFixture,
  type PreviewData,
} from "./frames";

const sample = {
  workspace: "Northside Studio",
  inviter: "Samira Patel",
  invitee_name: "Nadia Okafor",
  invitee_email: "nadia@northside.org",
  other_email: "nadia.personal@mail.example",
  role: "Member",
  scope: "Full workspace",
  reference: "IN-318",
  expiry: "30 days",
  error_title: "Invitation link expired",
  error_action: "Review details",
};

const roleOptions = [
  {
    id: "Member",
    title: "Member",
    sub: "Access workspace channels and shared projects.",
    icon: "users" as const,
  },
  {
    id: "Admin",
    title: "Admin",
    sub: "Manage members, billing, and workspace settings.",
    icon: "shield" as const,
  },
  {
    id: "Guest",
    title: "Guest",
    sub: "Access only assigned channels or shared files.",
    icon: "user" as const,
  },
];

const scopeOptions = [
  {
    id: "Full workspace",
    title: "Full workspace",
    sub: "Join shared team spaces as a workspace member.",
    icon: "users" as const,
  },
  {
    id: "Design system project",
    title: "Design system project",
    sub: "Single-project guest access with edit permission.",
    icon: "file_text" as const,
  },
];

const inviteFacts = (
  {
    workspace = sample.workspace,
    inviter = sample.inviter,
    invitee_email = sample.invitee_email,
    role = sample.role,
    scope = sample.scope,
    reference = sample.reference,
    expiry = sample.expiry,
  }: PreviewData,
  includeExpiry = true,
) =>
  facts([
    ["Workspace", workspace],
    ...(!includeExpiry ? [["Invited by", inviter] as const] : []),
    ["Invitee", invitee_email],
    ["Role", role],
    ["Scope", scope],
    ...(includeExpiry ? [["Expires", expiry] as const] : []),
    ["Reference", reference],
  ]);

const sentReceipt = (
  {
    workspace = sample.workspace,
    inviter = sample.inviter,
    invitee_email = sample.invitee_email,
    role = sample.role,
    reference = sample.reference,
  }: PreviewData,
  summary: string,
) => receipt(`${workspace} · ${role}`, reference, inviter, invitee_email, "waiting", summary);

const joinedOutcome = ({
  workspace = sample.workspace,
  inviter = sample.inviter,
  invitee_name = sample.invitee_name,
  role = sample.role,
  scope = sample.scope,
  reference = sample.reference,
}: PreviewData) => ({
  settled: true,
  slots: {
    highlight: result(`Welcome to ${workspace}`, `${role} access · ${scope}.`, "users"),
    facts: receipt(
      `${workspace} · ${role}`,
      reference,
      inviter,
      invitee_name,
      "received",
      `${invitee_name} joined ${workspace} (${scope}).`,
    ),
  },
});

export const inviteAccept = {
  data: sample,
  options: {
    resource_scoped_guest: "Guest access to one project",
    explicit_accept_decline: "Require explicit accept or decline",
    admin_approval: "Hold external guest for admin approval",
    wrong_account: "Signed in with a different email",
    expired_link: "Invite link expired or revoked",
    invalid_code: "Mistyped verification code",
  },
  resolveLink: ({ screen, data, address, option, get }) => {
    const {
      inviter = sample.inviter,
      invitee_email = sample.invitee_email,
      other_email = sample.other_email,
    } = data;

    if (screen.id === "compose" && address === "compose/actions") {
      const collection = screen.components.find(({ id }) => id === "collection");
      if (collection?.c === "Field") {
        const fieldAddress = "compose/collection/field";
        const raw = get(`${fieldAddress}/$draft`) ?? get(fieldAddress);
        const email = typeof raw === "string" ? raw.trim() : invitee_email;
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return {
            inspect: "error",
            copy: {
              ...data,
              error_title: "Invalid email address",
              error_action: "Return to invite",
              retry_step: "compose",
              error_reason: "Enter a valid email address before sending an invitation.",
            },
            fieldError: { address: fieldAddress, message: "Enter a valid email address." },
          };
        }
        return { data: { ...data, invitee_email: email } };
      }
      const chosenChip = ["nadia@northside.org", "devon@northside.org", "tomas@northside.org"].find(
        (_, index) => get(`compose/collection/r${index + 1}`) === true,
      );
      if (chosenChip) return { data: { ...data, invitee_email: chosenChip } };
    }

    if (screen.id === "choose_role" && address === "choose_role/actions") {
      const collection = screen.components.find(({ id }) => id === "collection");
      const index =
        collection?.c === "Chips"
          ? roleOptions.findIndex((_, i) => get(`choose_role/collection/r${i + 1}`) === true)
          : Number(get("choose_role/collection/$at") ?? -1);
      const picked = roleOptions[index]?.id;
      if (picked) {
        return {
          data: {
            ...data,
            role: picked,
            ...(picked === "Guest" && option !== "resource_scoped_guest"
              ? { scope: "Design system project" }
              : {}),
          },
        };
      }
    }

    if (screen.id === "choose_scope" && address === "choose_scope/actions") {
      const index = Number(get("choose_scope/collection/$at") ?? -1);
      const picked = scopeOptions[index]?.id;
      if (picked) {
        return {
          data: {
            ...data,
            scope: picked,
            role: picked === "Full workspace" ? "Member" : "Guest",
          },
        };
      }
    }

    if (screen.id === "manage_pending" && address === "manage_pending/actions/r2") {
      return {
        inspect: "refusal",
        copy: {
          ...data,
          refusal_reason: `Invitation revoked by ${inviter}. The invite link is no longer valid.`,
        },
      };
    }

    if (screen.id === "invite_landing" && address === "invite_landing/actions") {
      if (option === "wrong_account" && !data.switched) {
        return {
          data: { ...data, switched: "yes" },
          inspect: "error",
          copy: {
            ...data,
            error_title: "Wrong account",
            error_action: "Switch account",
            retry_step: "invite_landing",
            error_reason: `Sent to ${invitee_email}. Signed in as ${other_email}.`,
          },
        };
      }
      if (option === "expired_link") {
        return {
          inspect: "error",
          copy: {
            ...data,
            error_title: "Invitation link expired",
            error_action: "Back to invite",
            retry_step: "invite_landing",
            error_reason: `Link expired or revoked. Ask ${inviter} for a new invite.`,
          },
        };
      }
    }

    if (screen.id === "verify_identity" && address === "verify_identity/actions") {
      const collection = screen.components.find(({ id }) => id === "collection");
      if (collection?.c === "Field" && option === "invalid_code" && !data.code_retried) {
        return {
          data: { ...data, code_retried: "yes" },
          inspect: "error",
          copy: {
            ...data,
            error_title: "Code not verified",
            error_action: "Re-enter code",
            retry_step: "verify_identity",
            error_reason: `Code did not match. Enter the 6-digit code for ${invitee_email}.`,
          },
          fieldError: {
            address: "verify_identity/collection/field",
            message: "Incorrect verification code. Try again.",
          },
        };
      }
    }

    if (screen.id === "quick_setup" && address === "quick_setup/actions") {
      const collection = screen.components.find(({ id }) => id === "collection");
      if (collection?.c === "Field") {
        const fieldAddress = "quick_setup/collection/field";
        const raw = get(`${fieldAddress}/$draft`) ?? get(fieldAddress);
        const name = typeof raw === "string" ? raw.trim() : (data.invitee_name ?? sample.invitee_name);
        if (!name) {
          return {
            inspect: "error",
            copy: {
              ...data,
              error_title: "Name required",
              error_action: "Return to setup",
              retry_step: "quick_setup",
              error_reason: "Enter your display name so teammates recognize you.",
            },
            fieldError: { address: fieldAddress, message: "Enter your full name." },
          };
        }
        return { data: { ...data, invitee_name: name } };
      }
    }
  },
  steps: (data, option) => {
    const {
      workspace = sample.workspace,
      inviter = sample.inviter,
      invitee_name = sample.invitee_name,
      invitee_email = sample.invitee_email,
      role = sample.role,
      scope = sample.scope,
      reference = sample.reference,
      expiry = sample.expiry,
    } = data;

    const byRole = roleOptions.findIndex(({ id }) => id === role);
    const byScope = scopeOptions.findIndex(({ id }) => id === scope);
    const postVerifyNext = option === "admin_approval" ? "awaiting_approval" : "quick_setup";

    return {
      people: {
        slots: {
          summary: {
            Stats: {
              tiles: [
                { label: "Members", value: "8" },
                { label: "Pending", value: "1" },
              ],
            },
            Banner: {
              icon: "shield",
              text:
                option === "admin_approval"
                  ? "Admin approval is required before external guests join."
                  : "Members and guests see only the workspaces or files they are invited to.",
            },
          },
          collection: {
            List: {
              rows: [
                { section: "Active members", title: inviter, meta: "Owner · Full workspace", badge: "Admin" },
                {
                  section: "Pending",
                  title: "Alex Rivera",
                  meta: `Expires in ${expiry}`,
                  badge: "Pending",
                  goto: "manage_pending",
                },
              ],
            },
            Card: {
              title: workspace,
              meta: "10 active · 1 pending",
              body: "Shared workspace with role-based access and invite link controls.",
              badge: "Active",
              goto: "compose",
            },
          },
        },
        next: "compose",
      },
      compose: {
        slots: {
          collection: {
            Field: { kind: "email", label: "Invitee email", value: invitee_email },
            Chips: {
              style: "choose",
              items: [
                { label: "Nadia Okafor", on: invitee_email === "nadia@northside.org" },
                { label: "Devon Brooks", on: invitee_email === "devon@northside.org" },
                { label: "Tomas Vega", on: invitee_email === "tomas@northside.org" },
              ],
            },
          },
          context: {
            Note: {
              icon: "link",
              text: `Shareable link active (${scope}, expires in ${expiry}). Copy or reset in workspace settings.`,
            },
            Banner: {
              icon: "users",
              text: "Invites matching @northside.org auto-upgrade to paid Member seats.",
            },
          },
        },
        next: "choose_role",
      },
      choose_role: {
        slots: {
          collection: {
            Choice: {
              question: `Access level in ${workspace}`,
              at: byRole >= 0 ? byRole : 0,
              options: roleOptions.map(({ title, sub, icon }) => ({ title, sub, icon })),
            },
            Chips: {
              style: "choose",
              items: roleOptions.map(({ id, title }) => ({
                label: title,
                on: id === role,
              })),
            },
          },
          related: {
            List: {
              rows: [
                { title: "#general", meta: "Workspace announcements", badge: "Default" },
                { title: "#studio-updates", meta: "Weekly project notes", badge: "Default" },
              ],
            },
          },
        },
        next: option === "resource_scoped_guest" ? "choose_scope" : "review_invite",
      },
      choose_scope: {
        slots: {
          collection: {
            Choice: {
              question: "Where should this invite grant access?",
              at: byScope >= 0 ? byScope : 1,
              options: scopeOptions.map(({ title, sub, icon }) => ({ title, sub, icon })),
            },
          },
          context: banner("Verified @northside.org addresses upgrade from Guest to Member."),
        },
        next: "review_invite",
      },
      review_invite: {
        slots: {
          facts: inviteFacts(data),
          context: note(
            option === "admin_approval"
              ? `Invitees must wait for an admin to approve external access. Expires in ${expiry}.`
              : `No access is granted until ${invitee_email} verifies and accepts. Expires in ${expiry}.`,
          ),
        },
        next: "invite_sent",
      },
      invite_sent: {
        slots: {
          facts: facts([["Scope", data.scope ?? sample.scope]]),
          summary: sentReceipt(data, `Expires in ${expiry}. Not yet accepted.`),
        },
        handoff: option === "explicit_accept_decline" ? "preview_decision" : "invite_landing",
      },
      manage_pending: {
        slots: {
          facts: inviteFacts(data),
          actions: actions(
            ["Resend invite", "send", "invite_sent"],
            ["Revoke invite", "lock", "state_refusal"],
          ),
        },
      },
      invite_landing: {
        slots: {
          header: {
            Hero: {
              title: `You're invited to ${workspace}`,
              sub: `${inviter} invited you as ${role} (${scope}).`,
            },
          },
          highlight: {
            Card: {
              title: `${inviter} invited you`,
              meta: `Ref ${reference}`,
              body: `Join ${workspace} as ${role} with ${scope.toLowerCase()} access.`,
              badge: role,
              icon: "mail",
            },
          },
          facts: facts([
            ["Workspace", workspace],
            ["Role", role],
            ["Scope", scope],
            ["Invited email", invitee_email],
          ]),
        },
        next: "verify_identity",
      },
      preview_decision: {
        slots: {
          highlight: {
            Card: {
              title: `${inviter} invited you`,
              meta: `Ref ${reference}`,
              body: `Accepting grants ${role} access to ${workspace} (${scope}).`,
              badge: role,
              icon: "mail",
            },
          },
          facts: facts([
            ["Workspace", workspace],
            ["Role", role],
            ["Scope", scope],
            ["Invited email", invitee_email],
          ]),
          actions: actions(["Accept invite", "check", "verify_identity"], ["Decline", "lock", "declined"]),
        },
      },
      declined: {
        settled: true,
        slots: {
          facts: inviteFacts(data, false),
          context: note(`${invitee_email} declined this invitation. No workspace access was granted.`),
        },
      },
      verify_identity: {
        slots: {
          facts: facts([
            ["Workspace", workspace],
            ["Invited email", invitee_email],
            ["Reference", reference],
          ]),
          collection: {
            Field: {
              kind: "code",
              label: "Verification code",
              length: 6,
              hint: `6-digit code sent to ${invitee_email}.`,
            },
            Choice: {
              question: "Confirm ownership of your invited email",
              at: 0,
              options: [
                {
                  title: "Email verification code",
                  sub: `Send a 6-digit code to ${invitee_email}`,
                  icon: "mail",
                },
                {
                  title: "Continue with SSO",
                  sub: "Sign in with your organization identity provider",
                  icon: "shield",
                },
              ],
            },
          },
        },
        next: postVerifyNext,
      },
      quick_setup: {
        slots: {
          collection: {
            Field: {
              kind: "text",
              label: "Full name",
              value: invitee_name,
              hint: "Shown to teammates in this workspace.",
            },
            Choice: {
              question: "Join default channels and alerts",
              at: 0,
              options: [
                {
                  title: "Join default channels",
                  sub: "Add #general and #studio-updates automatically",
                  icon: "users",
                },
                {
                  title: "Skip default channels",
                  sub: "Pick channels manually after joining",
                  icon: "user",
                },
              ],
            },
          },
        },
        next: "joined",
      },
      awaiting_approval: {
        slots: {
          facts: facts([["Scope", data.scope ?? sample.scope]]),
          summary: receipt(
            `${workspace} · ${role}`,
            reference,
            invitee_email,
            inviter,
            "waiting",
            `Email verified. Waiting for an admin to approve ${scope} access.`,
          ),
          context: note("You will get an email once an admin approves your request."),
        },
        handoff: "admin_review",
      },
      admin_review: {
        slots: {
          facts: inviteFacts(data, false),
          actions: actions(
            ["Approve access", "check", "joined"],
            ["Deny request", "lock", "approval_denied"],
          ),
        },
      },
      approval_denied: {
        settled: true,
        slots: {
          facts: inviteFacts(data, false),
          context: note("Admin approval was declined. No workspace access was granted."),
        },
      },
      joined: joinedOutcome(data),
    };
  },
  states: (data) => ({
    empty: { next: "compose" },
    waiting: {
      slots: {
        facts: facts([["Scope", data.scope ?? sample.scope]]),
        summary: sentReceipt(data, "Waiting for invitee response."),
      },
    },
    error: {
      slots: {
        facts: inviteFacts(data, false),
        context: banner(
          data.error_reason ??
            `This invite link expired or was revoked. Ask ${data.inviter ?? sample.inviter} for a new one.`,
        ),
      },
      next: data.retry_step ?? "invite_landing",
    },
    refusal: {
      settled: true,
      slots: {
        facts: inviteFacts(data, false),
        context: note(
          data.refusal_reason ??
            "This invitation was declined or is ineligible. No workspace access was granted.",
        ),
      },
    },
    success: joinedOutcome(data),
  }),
} satisfies FlowFixture;
