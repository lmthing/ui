# Invite and Accept (invite_accept)

Job: An existing member or organizer invites one or more people into a shared workspace, resource, or group with a chosen role and scope, and each invitee verifies their identity and accepts or declines the invitation. Roles: Inviter (owner, admin, member, or organizer sending and managing invites) and Invitee (new or existing user receiving, authenticating, and accepting or declining the invite).

## References

| App | Platform | Source URL | What we looked at |
|---|---|---|---|
| Slack | Web, Desktop, iOS, Android | https://slack.com/help/articles/201330256-Invite-new-members-to-your-workspace | Inviter flow (email addresses or 30-day shareable link, member vs. guest role, default channels, admin-approval gate). |
| Slack | Web, Desktop, iOS, Android | https://slack.com/help/articles/212675257-Join-a-Slack-workspace | Invitee acceptance flow via email or link, passwordless email verification code / Google / Apple sign-in, profile setup, and landing in default channels. |
| Notion | Web, Desktop, iOS, Android | https://www.notion.com/help/guides/who-should-be-a-workspace-member-who-should-be-a-guest | Workspace-wide member invites vs. page-scoped guest invites, verified-domain auto-promotion, seat impact, and email code onboarding. |
| Figma | Web, Desktop | https://help.figma.com/hc/en-us/articles/1500008023902-Accept-invitations | Multi-channel acceptance (email link, in-app notification panel with Accept/Decline, open link sharing), view vs. edit permissions, and Enterprise guest admin-approval gating. |
| Linear | Web, Desktop | https://linear.app/docs/invite-members | Comma-separated batch email invites, role and default team assignment, SAML SSO / JIT provisioning bypass, and admin-only invite toggles. |
| Apple Family Sharing | iOS, iPadOS, macOS | https://support.apple.com/en-us/108380 | Organizer sending invites via Messages, Mail, AirDrop, or In-Person; invitee accepting in Settings or Messages, region/account checks, and shared-service opt-in. |
| Apple Family Sharing | macOS | https://support.apple.com/en-ie/guide/mac-help/mh2fd47a0f16/mac | Mac System Settings family invitation management, in-person Apple Account verification code, and single-group membership constraints. |
| Slack (App Store) | iOS | https://apps.apple.com/app/slack/id618783545 | Shipped iOS workspace member management and mobile invite-link sharing flow. |
| Figma (App Store) | iOS | https://apps.apple.com/app/figma-view-comment-mirror/id1152747209 | Shipped iOS companion file-permission sharing (Can view vs. Can edit) contrasted with desktop/web workspace-level invites. |
| Linear Mobile (App Store) | iOS | https://apps.apple.com/app/linear-mobile/id1549419808 | Shipped iOS workspace member settings and bulk email invite entry with team-assignment checkboxes. |
| Notion (App Store) | iOS | https://apps.apple.com/app/notion-notes-tasks-ai/id1232780281 | Shipped iOS Settings & members modal with email invites, member-limit cues, and copy-to-clipboard workspace links. |
| Refero (Add & Invite People patterns) | Web / iOS | https://refero.design | Curated Slack, Figma, Linear, and Notion invitation modals, role/permission pickers, and zero-member empty states prompting initial team invites. |
| 60fps.design | iOS / Web | https://60fps.design | Real-world authentication and onboarding micro-interactions: 4-to-6 digit auto-focus OTP boxes, verification checkmark morphs, error shakes, and native share-sheet presentations. |

## Common flow

### Inviter role

1. **People & Access Entry**
   - **Screen shows (top to bottom):** Header with workspace/group/resource name; current members and guests list with role badges; pending invitations section (showing email/name, role, expiry, and resend/revoke controls); primary Invite CTA.
   - **Primary action:** Open invite composer (or copy shareable invite link).
   - **What happens next:** Opens the Invite Composer modal, sheet, or dedicated screen.

2. **Invite Composer**
   - **Screen shows (top to bottom):** Header naming the target workspace, file, or group; recipient input supporting one or multiple emails/contacts (or share channel picker like Messages/Mail/AirDrop); role and permission selector (e.g., Admin, Member, Guest; Can view vs. Can edit); optional scope/defaults (default channels, teams, or specific pages); optional seat/billing notice when paid seats are affected; shareable invite link bar (when enabled); send button.
   - **Primary action:** Send invite (or Request invitation when admin approval is required).
   - **What happens next:** Dispatches email/message/in-app notifications (or routes to an admin approval queue), adds the recipients to the Pending Invitations list, and shows confirmation feedback.

3. **Pending Invitations Management**
   - **Screen shows (top to bottom):** Header; list of sent invitations with recipient, assigned role, sent/expiry date, and status (Pending, Expired, Awaiting admin approval); row actions to Resend or Revoke.
   - **Primary action:** Resend or revoke a pending invite.
   - **What happens next:** Resend refreshes delivery/expiry; Revoke immediately invalidates the invite token and removes the pending row.

### Invitee role

1. **Invitation Landing / Preview**
   - **Screen shows (top to bottom):** Workspace, team, or resource identity (logo/avatar, name, and who invited them); role and access scope summary (what they are joining and what they will share or access); primary Accept / Join button and secondary Decline option (especially in in-app notifications or personal group invites).
   - **Primary action:** Accept / Join (or Sign in to accept).
   - **What happens next:** If the invitee is already signed into the matching account, proceeds directly to confirmation/onboarding; otherwise routes to authentication.

2. **Identity Verification & Account Gate (when unauthenticated or mismatched)**
   - **Screen shows (top to bottom):** Contextual header reminding the user which invite they are accepting; prefilled invited email address; sign-in options (email verification code / magic link, Google/Apple SSO, or password) and a switch-account escape hatch if signed into a different email; verification code entry step for passwordless flows.
   - **Primary action:** Verify code or complete sign-in.
   - **What happens next:** Confirms account ownership of the invited address and advances to lightweight profile/preference setup (new users) or straight into the destination (existing users).

3. **Quick Setup & Arrival**
   - **Screen shows (top to bottom):** For first-time users, minimal profile setup (full name, optional avatar) or shared-service opt-ins (e.g., Apple Family Sharing location/subscriptions); confirmation state or direct redirect into the workspace, default channels, or shared file.
   - **Primary action:** Complete setup / Open workspace.
   - **What happens next:** Marks the invitation accepted, notifies the inviter (optional), and lands the invitee directly in the invited resource.

## States

- **Empty**
  - *Inviter:* New workspace or group with only the founder/organizer shows an inviting prompt highlighting the benefits of adding teammates/family and surfacing both email entry and one-tap link copy.
  - *Invitee:* In-app invitations panel with no pending invites shows a quiet empty state ("No pending invitations").
- **Waiting**
  - *Inviter:* Sent invitations appear in a Pending section with timestamp, expiry countdown (e.g., 30 days in Slack), and quick Resend / Revoke controls. If the inviter lacks permission and submitted an invite request, it shows "Pending admin approval".
  - *Invitee:* When Enterprise/Organization policy requires admin sign-off on external guests (Slack, Figma), accepting transitions to a clear waiting screen ("Access requested — waiting for an admin to approve") instead of a dead end.
- **Error**
  - *Inviter:* Inline validation for malformed emails, duplicate/already-a-member addresses, or seat-limit/domain restrictions; partial-batch feedback showing which emails succeeded and which failed.
  - *Invitee:* Expired, revoked, or malformed invite link shows a dedicated recovery screen explaining why the link no longer works and naming who to ask for a fresh invite. Wrong-account mismatch warns the user which email the invite was sent to and offers a one-tap "Switch account" button.
- **Refusal**
  - *Inviter:* If an invitee explicitly declines (Figma in-app notifications, Apple Family Sharing) or an admin denies an invite request, the inviter sees a quiet declined status or removal from pending rather than an error.
  - *Invitee:* Clicking Decline confirms the refusal cleanly, dismisses the invitation, and leaves no residual access. Eligibility blocks (e.g., already in another Apple Family group, or mismatched country/region) explain the exact constraint and what must change first.
- **Success**
  - *Inviter:* Toast or inline receipt confirming how many invites were sent (e.g., "3 invitations sent") and immediately reflecting them in the Pending list; once accepted, the person moves from Pending to Active Members.
  - *Invitee:* Smooth landing directly inside the invited workspace, default channels, or shared file (Slack, Notion, Figma) or a brief "You joined [Group]" confirmation before showing shared benefits (Apple Family Sharing).

## Where apps differ and why

- **Direct invite vs. shareable link vs. OS share sheet — SLOT (`actions` / `context`)**
  - A: Email-address batch entry with per-invite role assignment (Linear, Notion workspace settings), fits when access must be audited per individual and tied to specific emails.
  - B: Reusable shareable link with expiry and scope (Slack 30-day invite link, Figma link sharing), fits when onboarding a whole team or sharing broadly without typing every email.
  - C: Native OS channels plus in-person verification (Apple Family Sharing via Messages, Mail, AirDrop, or In-Person), fits consumer/household groups where people already have each other in contacts or sit side by side.
- **Resource-scoped guest vs. workspace-wide member — OPTION**
  - A: Dual-scope model separating free/limited external Guests on a single page/file/channel from paid workspace Members (Notion, Figma, Slack), fits when organizations collaborate with clients or contractors while controlling seat costs.
  - B: Uniform group membership (Apple Family Sharing), fits when every member shares the same group boundary.
- **Explicit Accept/Decline vs. silent auto-join on link click — OPTION**
  - A: Explicit preview card with Accept and Decline actions (Figma in-app notifications, Apple Family Sharing), fits when joining carries personal commitments, shared billing, or workspace clutter.
  - B: Clicking the email/share link immediately authenticates and joins (Slack email link, Notion page share, Linear), fits when intent is already high and extra confirmation clicks only add friction.
- **Admin approval gate on invites — OPTION**
  - A: Immediate invite dispatch by any member (default Slack, Free Linear), fits fast-growing or open teams.
  - B: Member invites become requests routed to workspace admins, or external guest acceptance triggers a "Request access" hold (Slack enterprise settings, Figma Org/Enterprise), fits regulated organizations controlling seats and data egress.
- **Authentication handoff — SLOT (`collection`)**
  - A: Passwordless email verification code / magic link plus social SSO (Slack, Notion), fits low-friction onboarding where new users should not invent a password mid-invite.
  - B: Platform identity account or SAML SSO with Just-In-Time provisioning (Apple Account in Family Sharing, Linear Enterprise SSO), fits ecosystems where identity is already managed centrally.

## Slot alternatives (mapped to our catalog)

### Step 1 (Inviter): People & Access Entry

- **header**
  - `Header` (`emphasis=normal`, `detail=brief`) — Workspace/group title with primary "Invite" button.
- **summary**
  - `Stats` (`arrange=strip`, `figures=exact`, `emphasis=quiet`) — Seat usage (active members, guests, available seats) for paid workspaces (Notion, Linear, Figma).
  - `Banner` (`tone=neutral`, `emphasis=quiet`) — Policy notice when admin approval is required for new invites (Slack, Figma).
- **collection**
  - `People` (`arrange=rows`, `lead=avatar`, `trail=badge`, `detail=full`) — Active members and guests list with role pills (Slack, Notion, Linear, Apple Family Sharing).
  - `GuestList` (`group=sections`, `lead=avatar`, `trail=badge`, `detail=brief`) — Partitioned active vs. pending invitees when RSVP/acceptance status is central (Apple Family Sharing, group invites).
  - `List` (`group=sections`, `lead=avatar`, `trail=badge`, `detail=brief`) — Pending invitations list with expiry metadata and row actions (Slack, Linear).
  - `Empty` (`emphasis=normal`, `media=icon`) — Shown when a new workspace has zero collaborators yet, surfacing an inline "Invite your team" CTA as a first-run milestone (Refero Empty States & Onboarding patterns).
- **actions**
  - `Button` (`emphasis=hero`, `tone=neutral`) — Primary "Invite people" / "Add member" trigger.

### Step 2 (Inviter): Invite Composer

- **header**
  - `Header` (`emphasis=normal`, `detail=brief`) — Modal/sheet title ("Invite to [Workspace]").
- **collection**
  - `Field` (`detail=full`, `labels=all`) — Email address input supporting comma-separated or multi-recipient entry (Slack, Notion, Linear, Figma).
  - `Chips` (`arrange=strip`, `overflow=all`, `lead=avatar`) — Entered recipient or real-time collaborator pills with validation state and one-tap remove (Slack, Notion, Linear, Figma, Refero Add & Invite People patterns).
  - `Choice` (`arrange=rows`, `lead=icon`, `trail=check`, `detail=full`) — Role/permission selector explaining Member vs. Guest or Can edit vs. Can view, keeping file-level sharing distinct from workspace-wide membership (Notion, Figma iOS/Web, Slack).
  - `Checklist` (`lead=check`, `detail=brief`) — Optional default channels or teams to pre-assign on join (Slack, Linear Mobile).
- **context**
  - `MISSING:InviteLinkBar` — Shareable invite URL bar with scope pill (e.g., "Anyone with link can view"), expiry indicator (e.g., "Expires in 30 days"), one-tap Copy action, and Reset/Revoke control; appears in Slack, Notion, Figma, and Linear (>=4 apps), cannot be expressed with `Field` or `KeyValue` (which lack copy-token, scope, expiry, and rotate/revoke bindings), and binds cleanly to `{ url, scope, expiresAt?, active, copied?, onCopy, onRotate?, onRevoke? }`.
  - `Banner` (`tone=warn`, `emphasis=quiet`) — Seat-billing or verified-domain auto-promotion notice (Notion, Figma).
- **actions**
  - `Actions` (`emphasis=hero`, `arrange=rows`) — Primary "Send invites" (or "Request invitation") and secondary "Cancel".

### Step 1 (Invitee): Invitation Landing / Preview

- **header**
  - `Header` (`emphasis=quiet`, `detail=brief`) — Minimal brand/app chrome so focus stays on the invitation card.
- **highlight**
  - `Hero` (`emphasis=hero`, `media=thumb`, `detail=full`) — Workspace/group emblem, invitation headline ("[Name] invited you to [Workspace]"), and inviter attribution (Slack, Notion, Apple Family Sharing).
  - `Card` (`emphasis=hero`, `media=thumb`, `detail=full`) — Compact invite preview card for in-app notification drawers or sheets (Figma, Apple Family Sharing).
- **facts**
  - `KeyValue` (`labels=all`, `detail=brief`) — Assigned role, access scope (workspace vs. specific page/file), and invited email address (Notion, Figma).
  - `People` (`arrange=strip`, `lead=avatar`, `detail=brief`) — Avatar stack of existing members/organizers to establish social trust (Slack, Apple Family Sharing).
- **context**
  - `Banner` (`tone=bad`, `emphasis=normal`) — Shown on expired/revoked links, wrong-account mismatch, or region/group-limit eligibility blocks (Slack, Figma, Apple Family Sharing).
  - `Banner` (`tone=warn`, `emphasis=normal`) — Shown when acceptance requires admin approval before access unlocks (Slack, Figma).
- **actions**
  - `Actions` (`emphasis=hero`, `arrange=rows`) — Primary "Accept invite" / "Join workspace" and optional secondary "Decline" or "Switch account".

### Step 2 (Invitee): Identity Verification & Account Gate

- **header**
  - `Header` (`emphasis=normal`, `detail=brief`) — Contextual title ("Confirm your email" or "Sign in to join [Workspace]").
- **collection**
  - `SignInOptions` (`emphasis=hero`, `arrange=rows`) — Email + SSO providers (Google, Apple, SAML SSO) for authenticating into the invited address (Slack, Notion, Figma, Linear).
  - `MISSING:VerificationCode` — Segmented one-time code input (typically 6 digits) with paste-to-fill, destination email/device display, resend cooldown timer, and inline error state; appears in Slack (magic confirmation code), Notion (temporary login code), and Apple Family Sharing (in-person nearby-device verification code) (>=3 apps), cannot be expressed cleanly with a single generic `Field` (lacks digit-slot contract, resend cooldown, and destination binding), and binds cleanly to `{ destination, length, expiresInSec?, resendCooldownSec?, error? }`.
- **actions**
  - `Actions` (`emphasis=normal`, `arrange=rows`) — "Continue", "Resend code", or "Use a different email".

### Step 3 (Invitee): Quick Setup & Arrival

- **header**
  - `Header` (`emphasis=normal`, `detail=brief`) — Welcome title for first-time account setup.
- **collection**
  - `Field` (`detail=full`, `labels=all`) — Minimal profile inputs (full name, optional title) for brand-new accounts (Slack, Notion).
  - `Checklist` (`lead=check`, `trail=toggle`, `detail=brief`) — Optional shared-service opt-ins (e.g., location sharing, shared subscriptions in Apple Family Sharing).
- **highlight**
  - `Success` (`emphasis=hero`, `tone=good`) — Brief arrival confirmation ("You're in [Workspace]") when landing is not an immediate redirect into a document or channel (Apple Family Sharing, Slack).
- **actions**
  - `Button` (`emphasis=hero`, `tone=good`) — "Join workspace" / "Done".

## Motion

- **Hand-off (invite sent / link copied / share sheet):** Sending invites produces an immediate confirmation toast/banner while new rows appear smoothly in the Pending Invitations list; copying a shareable link flips the button label/icon briefly ("Copied") without leaving the modal, and native share sheets present with spring-damped sheet physics (`60fps.design`). Existing signature: `record_arrive` when pending invite rows enter the list.
- **Confirm (invite accepted / code verified):** In passwordless verification flows, segmented 4-to-6 digit OTP boxes auto-advance focus cleanly on type or paste and morph into a crisp checkmark confirmation once verified (`60fps.design`), before routing into the workspace or file so the handoff feels trustworthy and complete. Existing signature: `check_burst` on verification/acceptance confirmation.
- **Refusal (invalid code, decline, expired link, or blocked join):** Mistyped OTP codes use a brief, low-amplitude horizontal shake on the code input to signal retry without clearing context (`60fps.design`). Declining an in-app invite smoothly collapses/dismisses the notification row; invalid, expired, or ineligible invites present a static, calm recovery view without celebratory motion. Existing signature: `none`.

## Copy patterns

- **Screen titles:** "Invite people to [Workspace]", "Share [File/Page]", "You're invited to [Workspace]", "Pending invitations".
- **Primary action labels:**
  - *Inviter:* "Send invite", "Send 3 invites", "Copy invite link", "Request invitation", "Resend", "Revoke".
  - *Invitee:* "Join workspace", "Accept invite", "Open in [App]", "Request access", "Decline", "Switch account".
- **Empty lines:**
  - *Inviter:* "No pending invitations. Invite teammates by email or share a link."
  - *Invitee:* "No pending invitations right now."
- **Waiting lines:**
  - *Inviter:* "Pending — expires in 30 days" or "Waiting for admin approval".
  - *Invitee:* "Access requested. You'll get an email as soon as an admin approves your request."
- **Error / recovery lines:**
  - *Expired link:* "This invitation has expired or was revoked. Ask [Inviter / an admin] to send a new one."
  - *Wrong email:* "This invite was sent to [invited@email.com]. You're signed in as [other@email.com]."

## Edge cases

- **Wrong-account / email mismatch:** Invitee clicks an email link while already logged into a personal or alternate work account in the browser; good apps detect the mismatch, show both addresses clearly, and offer a one-tap "Switch account" rather than a cryptic 403 error (Figma, Slack, Notion).
- **Expired or revoked links:** Standard invite links expire (e.g., 30 days in Slack) or can be manually revoked/rotated; opening a dead link must explain the cause and offer a clear path to request a fresh invite.
- **Verified-domain auto-promotion:** Inviting someone as a free external Guest when their email matches the organization's verified domain automatically upgrades them to a paid Member (Notion); the UI should warn the inviter before sending to avoid surprise billing.
- **Enterprise admin-approval hold:** On locked-down workspaces (Slack, Figma), either the inviter's send becomes an approval request or the invitee's accept turns into a "Request access" hold — bridging `invite_accept` directly into `request_approve`.
- **Single-group & region exclusivity:** Consumer groups like Apple Family Sharing restrict users to one group at a time and require matching country/region settings plus two-factor authentication; failing these preconditions must explain the exact blocker rather than a generic failure.
- **Duplicate or already-member addresses in batch invites:** Pasting 10 emails where 2 are already members and 1 is malformed should not fail the entire batch; good apps send the valid invites and summarize skipped/invalid addresses inline.
- **SAML SSO / SCIM bypass:** In enterprise workspaces (Linear, Slack), users provisioned via an identity provider may join via Just-In-Time login without ever clicking an email invite; the invite UI should indicate when membership is managed externally.

Component proposals: [InviteLinkBar](../components/InviteLinkBar.md), [VerificationCode](../components/VerificationCode.md).

[Played gallery flow at 390 px](../evidence/invite_accept-390.png) (calm light, simulated records).
