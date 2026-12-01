# Edit Profile (edit_profile)

Job: Update a user's public or workspace identity details (avatar, display name, bio/headline, contact fields, and visibility) with clear preview and save semantics. Roles: Account owner (self-edit), Workspace admin (policy constraint / field locking).

## References

| App | Platform | Source URL | What we looked at |
|---|---|---|---|
| Slack | Web, Desktop, iOS, Android | https://slack.com/help and https://apps.apple.com/app/slack/id618783545 | Desktop profile panel -> "Edit profile" modal vs. mobile View Profile -> Edit Profile, display/full name, title, photo, and admin-locked fields |
| LinkedIn | Web, iOS, Android | https://www.linkedin.com and https://apps.apple.com/app/linkedin-network-job-finder/id288429040 | Sectioned profile editing ("Edit intro" modal for name/headline, separate photo editor, separate "About" summary editor) with explicit per-section Save |
| Instagram | iOS, Android, Web | https://help.instagram.com and https://apps.apple.com/app/instagram/id389801252 | Unified "Edit profile" form (photo, name, username, bio, links), 14-day name-change rate limit, unique handle validation, and Done/Submit save |
| Apple Contacts (My Card) | iOS | https://support.apple.com and https://apps.apple.com/us/app/contacts/id1069512615 | "My Card" Edit mode, avatar and Contact Poster customization, NameDrop card sharing, and "Name & Photo Sharing" audience control (Contacts Only vs. Always Ask) |
| Refero & Mobbin (Profile & Account patterns) | iOS, Android, Web | https://refero.design and https://mobbin.com | Cross-app profile view and identity-editing patterns: collapsible identity headers, avatar-first edit modals, grouped field lists, and mobile action sheets for photo management |
| 60fps.design & Godly (Profile motion) | iOS, Web | https://60fps.design and https://godly.website | Real-product profile micro-interactions: scroll-linked collapsible headers, shared-element avatar expansion into photo preview, backdrop-blur bottom sheets, and submit-button spinner-to-checkmark morphs |

## Common flow

### Role: Account owner (self-edit)

1. **View own profile**
   - Top to bottom: Navigation header, profile identity block (avatar/banner, display name, handle or headline, bio/status), profile metadata or links, prominent "Edit profile" button (or per-section edit pencil icons on LinkedIn).
   - Primary action: Edit profile (or tap a specific section's edit icon).
   - Next: Opens the edit surface (full-screen form, modal, or section sheet) at step 2.

2. **Edit identity fields**
   - Top to bottom: Cancel/Back and Save/Done header (or bottom sticky Save bar on web), avatar preview with "Edit picture" / "Customize" trigger, grouped text fields (name, username/display name, headline/title, bio/about, links, contact details), optional visibility/sharing controls, inline helper notes for limits or locked fields.
   - Primary action: Save / Done (or tap avatar to branch to step 3).
   - Next: Tapping avatar opens the photo picker/editor (step 3); tapping Save validates and commits changes, returning to step 1 with updated data (step 4).

3. **Update profile photo / visual identity (sub-flow)**
   - Top to bottom: Current avatar preview, action sheet or modal offering "Choose from library", "Take photo", "Customize poster/avatar", or "Remove current photo", followed by framing/crop preview and confirm action.
   - Primary action: Save photo / Use photo.
   - Next: Returns to step 2 (or directly to step 1 in apps where photo edits save independently, like LinkedIn).

4. **Confirm & reflect updates**
   - Top to bottom: Returns to the profile view showing the updated avatar and fields, accompanied by a brief non-blocking confirmation toast/banner (or silent update when changes are immediately visible).
   - Primary action: Continue browsing or share updated card (Apple Contacts).
   - Next: Exits the edit flow.

### Role: Workspace admin (policy constraint)

1. **Enforce identity field policy**
   - Top to bottom: Admin workspace settings listing profile fields synced from SCIM/SSO (e.g. legal name, primary email, job title).
   - Primary action: Lock or unlock user-editable fields.
   - Next: Affected fields appear read-only with an explanatory note on the account owner's step 2 screen.

## States

- **Empty**
  - *Account owner*: New or unconfigured profiles show an initials or silhouette placeholder avatar with an inviting "Add photo" affordance, and empty optional fields (bio, links, title) display concise placeholder examples rather than error chrome.
  - *Workspace admin*: Default workspace policy where all standard fields remain user-editable.
- **Waiting**
  - *Account owner*: Saving disables the Save/Done button and shows an inline spinner (or upload progress ring over the avatar while uploading a new image). Username availability checks show a subtle inline loading indicator inside the handle field.
  - *Workspace admin*: Standard save spinner while applying directory sync rules.
- **Error**
  - *Account owner*: Inline field-level validation without discarding other edits — e.g. username already taken or containing disallowed characters (Instagram), bio/headline exceeding character limit (LinkedIn 220-char headline), invalid URL format, or image file too large / unsupported format.
  - *Workspace admin*: Validation error if required directory mapping is missing.
- **Refusal**
  - *Account owner*: Explicit, non-editable lock or policy banner when a change is blocked — e.g. Instagram's "You can only change your name twice within 14 days" cooldown, or Slack's admin-managed fields synced from an identity provider that cannot be edited locally.
  - *Workspace admin*: Refusal when an external identity provider (SCIM) owns the field and local override is disabled.
- **Success**
  - *Account owner*: Modal/form dismisses back to the live profile view with updated fields immediately rendered, plus an optional quiet confirmation banner ("Profile saved"). In Apple Contacts, prompts or applies Name & Photo Sharing according to the user's audience preference.
  - *Workspace admin*: Policy saved banner; locked fields update on member profiles.

## Where apps differ and why

- **Single unified edit form vs. sectioned per-card edit modals — OPTION**
  - A: One unified "Edit profile" screen containing photo, name, handle, bio, and links (Instagram, Slack, Apple Contacts), fits when the profile has a compact set of 5–10 fields and users often update several at once.
  - B: Separate edit triggers per profile section — intro card, photo, about, experience — each with its own modal and Save button (LinkedIn), fits when a profile is a long multi-section document where a single giant form would be overwhelming.
- **Independent photo save vs. batched form save — OPTION**
  - A: Photo upload/removal commits immediately inside the photo sub-flow, separate from text fields (LinkedIn, Instagram web), fits when image upload/processing is slow and shouldn't block or be lost if text validation fails.
  - B: Photo selection stages a preview inside the edit form and commits alongside text fields on "Save changes" (Slack, Apple Contacts), fits when users expect "Cancel" to revert every change made during the edit session.
- **Unsaved changes guard on back/cancel — OPTION**
  - A: Prompt with a confirmation sheet ("Discard changes?") if the form is dirty (Slack, LinkedIn), fits forms with multi-line bio/about text that is painful to retype.
  - B: Backing out via the back arrow silently discards unsaved edits unless "Done" is tapped (Instagram mobile), fits quick single-field tweaks but is a known source of accidental data loss.
- **Edit surface presentation — SLOT (`highlight` / container)**
  - A: Full-screen push/modal form on mobile (Instagram, Apple Contacts, Slack mobile), fits small viewports where the keyboard occupies half the screen.
  - B: Centered overlay modal or side drawer over the live profile on desktop (Slack desktop, LinkedIn desktop), fits wide screens where preserving spatial context behind the modal reduces disorientation.
- **Audience / sharing control placement — SLOT (`facts` vs. `related`)**
  - A: Inline toggle and audience choice ("Contacts Only" vs. "Always Ask") inside the profile photo/poster flow (Apple Contacts), fits personal communication apps where profile updates are actively pushed to other people.
  - B: Separate privacy settings outside the edit-profile form (Instagram, LinkedIn), fits social networks where profile visibility is an account-wide setting rather than per-edit.

## Slot alternatives (mapped to our catalog)

### Step 1: View own profile
- `header`
  - `Header` (`emphasis=normal`, `detail=brief`, `trail=chevron|none`) — screen title or username with settings/menu action; on mobile profile screens (Mobbin, Godly), the top identity bar often collapses smoothly into a compact sticky header as the user scrolls past the hero avatar; Instagram, Slack, LinkedIn.
- `summary`
  - `Profile` (`emphasis=hero`, `media=thumb|cover`, `detail=full`) — avatar (often with an interactive ring or subtle edit badge on hover/tap), display name, handle/headline, and bio/status; Slack, Instagram, LinkedIn, Apple Contacts, Refero.
- `facts`
  - `Stats` (`arrange=strip`, `figures=short`, `emphasis=quiet`) — social counts (followers, connections) above the edit button; Instagram, LinkedIn.
  - `KeyValue` (`detail=full`, `labels=key`, `group=sections`) — contact details (email, phone, timezone, local time); Slack, Apple Contacts.
- `actions`
  - `Actions` (`arrange=strip|rows`, `emphasis=normal`) — primary "Edit profile" button + secondary "Share profile" button; Instagram, Slack, Apple Contacts.

### Step 2: Edit identity fields
- `header`
  - `Header` (`emphasis=normal`, `detail=brief`) — "Edit profile" title with Cancel and Done/Save actions; Instagram, Apple Contacts, Slack mobile.
- `summary`
  - `Profile` (`emphasis=normal`, `media=thumb`, `detail=brief`) — avatar preview paired with "Edit picture" / "Change photo" trigger; Instagram, Slack, Apple Contacts.
- `highlight`
  - `List` (`arrange=rows`, `group=sections`, `detail=full`) of `Field` items — grouped editable fields (Full name, Display name, Username, Headline, Bio, Links) with inline character counters and validation messages; Instagram, Slack, LinkedIn, Apple Contacts.
- `facts`
  - `Banner` (`tone=neutral|warn`, `detail=brief`, `lead=icon`) — explains rate limits (14-day name cooldown) or admin-locked SSO fields; Instagram, Slack.
  - `KeyValue` (`detail=brief`, `labels=all`, `mark=muted`) — read-only display of admin-locked fields (e.g. corporate email); Slack.
- `related`
  - `Choice` (`arrange=rows`, `trail=check`, `detail=brief`) — sharing audience ("Contacts Only" / "Always Ask") or pronoun/visibility selector; Apple Contacts, Instagram.
  - `List` (`arrange=rows`, `trail=chevron`, `detail=brief`) — drill-down rows for sub-editors (External links, Contact info, Contact Poster); Instagram, LinkedIn, Apple Contacts.
- `actions`
  - `Actions` (`arrange=strip|rows`, `emphasis=normal`) — explicit "Save changes" / "Done" and "Cancel" controls; Slack, LinkedIn, Instagram web.
- `context`
  - `Sheet` (`emphasis=normal`, `detail=brief`) — unsaved-changes confirmation ("Discard changes?" / "Keep editing"); Slack, LinkedIn.

### Step 3: Update profile photo / visual identity (sub-flow)
- `highlight`
  - `Photo` (`aspect=square`, `emphasis=hero`, `media=thumb`) — live circular/square preview of the selected avatar or poster; Instagram, LinkedIn, Apple Contacts, Slack.
  - `Camera` (`aspect=square`, `emphasis=hero`) — direct camera capture when user selects "Take photo"; Apple Contacts, Instagram.
- `actions`
  - `Sheet` (`emphasis=normal`, `detail=brief`) with `List` (`lead=icon`, `arrange=rows`) — source picker ("Choose from library", "Take photo", "Remove photo"); Instagram, Slack, LinkedIn, Apple Contacts.
  - `Actions` (`arrange=strip`, `emphasis=normal`) — "Use photo" / "Save" and "Cancel"; all 4 apps.

### Step 4: Confirm & reflect updates
- `context`
  - `Banner` (`tone=good`, `detail=brief`, `lead=check`) — brief non-blocking confirmation ("Profile updated"); Slack, LinkedIn.

## Motion

- **Profile scroll & avatar focus**: Collapsible profile headers shrink smoothly on scroll to keep the Edit action reachable, and tapping the avatar uses a shared-element expansion into the circular/poster photo preview so spatial context is preserved (observed on 60fps.design and Godly). *Catalog signature:* `none`.
- **Hand-off** (profile view -> edit form, or edit form -> photo picker): Vertical modal/sheet rise with spring easing and subtle backdrop blur on mobile (or centered fade-scale over a dimmed backdrop on desktop) so editing reads as a focused overlay over the live profile. *Catalog signature:* `none` (standard modal/sheet transition).
- **Confirm** (Save tapped and accepted): Save button smoothly morphs into a compact loading indicator while persisting and finishes with a brief checkmark confirmation before dismissing back to the updated profile view (observed on 60fps.design). *Catalog signature:* `check_burst`.
- **Refusal** (username taken, cooldown active, upload failed): Field border highlight + inline error slide-in; locked fields remain inert with muted styling rather than pretending to be editable. *Catalog signature:* `none`.

## Copy patterns

- **Titles**: "Edit profile", "Edit intro", "Edit about", "Change profile photo", "My Card".
- **Primary action labels**: "Edit profile", "Save", "Save changes", "Done", "Use photo".
- **Empty / helper lines**: "Add a short bio so people know what you do.", "Your display name is how you appear in messages.", "Up to 220 characters."
- **Waiting lines**: "Saving changes…", "Uploading photo…", "Checking username availability…".
- **Refusal / constraint lines**: "You can only change your name twice in 14 days.", "This field is managed by your workspace administrator."

## Edge cases

- **Username / handle collision and reservation**: Changing a unique handle (Instagram) requires real-time or submit-time uniqueness validation, clear character-set rules, and warning if the old handle may become available to others.
- **Rate-limited identity changes**: Enforce and clearly explain cooldowns (e.g. Instagram's 2 changes per 14 days) *before* the user spends time editing, or disable the field with the exact unlock date.
- **Admin-locked / SCIM-synced fields**: In enterprise workspaces (Slack), certain fields cannot be edited by the user; display them read-only with attribution ("Managed by your IT admin") rather than silently ignoring edits.
- **Dirty-form dismissal**: Guard against accidental loss of long bio/headline edits when tapping Back, pressing Escape, or clicking outside a desktop modal.
- **Large or malformed image uploads**: Client-side size/type validation and graceful fallback if an avatar upload times out, without discarding text edits made in the same session.
- **Cross-surface propagation delay**: If avatar or display-name updates take a few seconds to propagate across caches or shared contacts, optimistically update the local profile view so the user trusts that their save worked.
