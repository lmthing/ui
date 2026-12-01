# InviteLinkBar

## What it is

A compact shareable-link control displaying a read-only invitation URL, its access scope and optional expiry, a one-tap copy action with local confirmation, and optional rotate (reset) or revoke actions.

## Where it is seen

| App | Platform | Source URL | Usage |
| --- | --- | --- | --- |
| Slack | Web, Desktop, iOS, Android | https://slack.com/help/articles/201330256-Invite-new-members-to-your-workspace | 30-day shareable workspace invite link with copy button, expiry notice, and deactivate/reset control. |
| Notion | Web, Desktop, iOS, Android | https://www.notion.com/help/guides/who-should-be-a-workspace-member-who-should-be-a-guest | Workspace/page share link with access scope (`can view` / `can edit`), copy link button, and toggle/reset controls. |
| Figma | Web, Desktop | https://help.figma.com/hc/en-us/articles/1500008023902-Accept-invitations | File and team invite link bar pairing access scope selector with one-click copy link. |
| Linear | Web, Desktop | https://linear.app/docs/invite-members | Workspace invite link bar with copy, expiry/active status, and admin toggle/reset. |

## Why nearest existing components and shared axes do not work

* **`Invite` (`social` pack):** Built for social growth join-codes, QR codes, and curated "starter packs" of people to follow. It has no URL access-scope binding, no expiry timestamp, and no rotate/revoke security lifecycle.
* **`KeyValue` (Core):** Static read-only fact rows; cannot combine a live copy-to-clipboard action, scope badge, expiry status, and destructive rotate/revoke controls in one cohesive bar.
* **`Field` (Core):** Editable form input; an invite link is host-minted read-only data, not user-typed text.
* **Shared variant axes:** No shared axis adds clipboard copy feedback, expiry semantics, or rotate/revoke lifecycle actions to `KeyValue` or `Field`.

## Data contract

* **Required fields:**
  * `url`: settled host-minted invitation URL (`string`, valid URI)
  * `scope`: human-readable access scope label bound to the link's permission level (`string`, e.g., `"Join as member"`, `"Anyone with link can view"`)
  * `active`: whether the link is currently enabled (`boolean`)
* **Optional fields:**
  * `expiresAt`: settled ISO-8601 expiry timestamp (`string`)
  * `canRotate`: whether the current role may reset/regenerate the link (`boolean`)
  * `canRevoke`: whether the current role may disable the link (`boolean`)
* **Settled data requirement:** `url`, `scope`, and `active` must be settled server/host state; the UI must never fabricate a synthetic URL or mark a link revoked before host acknowledgement.
* **When it must NOT be offered:**
  * When the app or workspace policy forbids link-based invites (email-only or admin-provisioned SSO flows).
  * When no settled invitation URL exists for the current scope.

## Placement and pick line

* **Placement:** Core (`packages/ui/src/components/InviteLinkBar.tsx`) — used across unrelated domains (messaging, docs, design tools, project trackers, clinics, clubs).
* **Pick:** Share a host-minted invite URL with its access scope, optional expiry, one-tap copy, and rotate or revoke controls. Not a social join-code or starter pack (`Invite`), an editable text input (`Field`), or static facts (`KeyValue`).

## Slots

* `actions` (secondary invite method in the Invite Composer screen)
* `context` (access settings / share sheet header)

## Research records that use it

* [invite_accept.md](../research/invite_accept.md)

## States, motion and accessibility

* **States:**
  * `filled`: active link preview (middle-truncated cleanly), scope badge, expiry note if set, `Copy link` primary button, and optional `Reset` / `Disable` actions.
  * `success` (copied): transient inline confirmation (`Copied`) on the copy button without layout shift.
  * `waiting`: disables `Reset`/`Disable` while regenerating or revoking the link; keeps current URL legible until acknowledged.
  * `empty` / disabled (`active: false`): clearly states link invites are turned off with an `Enable link` action if permitted.
  * `error`: inline failure message if copy or rotate/revoke fails, leaving the previous valid link intact.
* **Motion:** `fast` kit press feedback on Copy; inline label swap to `Copied` with no layout jump; instant cut under reduced motion. No signature animation.
* **Accessibility:** Copy button announces `"Invite link copied"` via `aria-live="polite"`; URL text is selectable and labeled as read-only; destructive `Reset` / `Revoke` controls require explicit confirmation when active links exist and remain keyboard-reachable.
