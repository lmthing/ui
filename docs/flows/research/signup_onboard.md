# Sign Up & Onboard (signup_onboard)

Job: Take a first-time visitor from initial arrival through account creation (or deferred trial), preference/workspace setup, and into a personalized first-value experience. Roles: New User (individual learner, listener, or workspace creator), Invited Teammate (joining an existing workspace via invite link or SSO).

## References

| App | Platform | Source URL | What we looked at |
| --- | --- | --- | --- |
| Duolingo | iOS, Android, Web | https://goodux.appcues.com/blog/duolingo-user-onboarding and https://apps.apple.com/app/duolingo-language-lessons/id570060128 | Value-first deferred account creation, language picker with learner counts, motivation and daily-goal commitment steps, beginner vs. placement-test fork, and post-lesson signup prompt to save progress. |
| Notion | iOS, Android, Desktop, Web | https://useronboarding.academy/onboarding-teardowns/notion and https://apps.apple.com/app/notion-notes-tasks-ai/id1232780281 | Passwordless email verification code (OTP) and Google/Apple SSO, profile and use-case personalization (personal, school, team), optional teammate invites, and pre-populated starter templates with a getting-started checklist. |
| Linear | Desktop, Web, iOS | https://linear.app/docs/workspaces , https://useronboarding.academy/onboarding-teardowns/linear , and https://apps.apple.com/app/linear-mobile/id1636719542 | Passwordless email code / Google / SAML SSO entry, workspace name with auto-generated URL slug and data-region choice, theme preference (Light/Dark/System), skippable integrations and team invite step, and starter issues as an interactive checklist. |
| Headspace | iOS, Android, Web | https://goodux.appcues.com/blog/headspaces-mindful-onboarding-sequence and https://apps.apple.com/app/headspace-mindful-meditation/id493145008 | Calm value-proposition entry, experience-level and goal self-selection, routine-anchored reminder setup ("after morning coffee" / "before bed") before OS notification permission, and immediate short first session. |
| Spotify | iOS, Android, Desktop, Web | https://sameup.co/en/blog/ui-ux/spotifys-onboarding-the-anatomy-of-delivering-value-on and https://apps.apple.com/app/spotify-music-and-podcasts/id324684580 | Low-friction social/email/phone signup and visual grid artist-picking step (minimum selections required) that seeds the first home feed immediately. |
| Mobbin & Refero (Onboarding & Sign-Up patterns) | iOS, Android, Web | https://mobbin.com , https://mobbin.com/blog , and https://refero.design | Cross-app onboarding benchmarks (1,460+ analyzed flows on Mobbin Blog), progressive profiling before paywalls, contextual permission priming, and single-digit OTP screens with inbox deep-links. |
| 60fps.design & Godly (Onboarding motion) | iOS, Web | https://60fps.design and https://godly.website | Real-product onboarding transitions: split-screen SaaS hero layouts, progressive-disclosure illustration morphs, organic filling progress bars, and milestone celebration micro-interactions. |

## Common flow

### Role: New User (individual or workspace creator)

1. **Welcome & entry**
   - Shows top to bottom: brand/value hero communicating the core promise (Headspace, Spotify, Duolingo), primary "Get started" action (deferred signup on Duolingo) or direct provider sign-in stack (Google, Apple, Email/SSO on Notion, Linear, Spotify), and a quiet "Already have an account? Log in" link.
   - Primary action: "Get started" or choose a sign-in provider.
   - Next: Proceeds either to email verification/auth (Notion, Linear) or straight into personalization before creating an account (Duolingo).
2. **Authenticate & verify (upfront or deferred)**
   - Shows top to bottom: step indicator or back header, email/phone input (if not using OAuth/SSO), or a 4–6 digit one-time verification code entry screen with resend timer and "Change email" escape hatch (Notion, Linear).
   - Primary action: "Continue" / "Verify code".
   - Next: Confirms identity and advances to profile/workspace setup (or saves already-completed trial progress on Duolingo).
3. **Personalization & intent setup**
   - Shows top to bottom: progress bar (`Steps`), single focused question ("What brings you here?", "Pick your daily goal", "How do you plan to use this?", "Pick 3+ artists"), selectable cards/list/grid of options with optional reassurance microcopy ("You can change this later"), and a primary continue button (plus "Skip" on optional steps).
   - Primary action: Select one or more options and tap "Continue".
   - Next: Advances through 2–5 short steps: skill/placement fork (Duolingo), workspace name + URL slug + data region + theme (Linear), or routine-anchored reminder picker (Headspace).
4. **Optional team invite / integrations (collaborative apps)**
   - Shows top to bottom: progress header, copyable invite link or comma-separated email input with role selector (Notion, Linear), or optional tool connections (GitHub/Slack on Linear, Calendar on Notion).
   - Primary action: "Send invites & continue" (with a prominent quiet "Skip for now" action).
   - Next: Provisions the personalized workspace or feed.
5. **First-value handoff (ready state)**
   - Shows top to bottom: brief welcome/ready confirmation (or direct landing without a dead-end splash), pre-populated starter content tailored to the user's choices (seeded playlists on Spotify, starter pages/templates on Notion, starter issues on Linear, first mini-lesson on Duolingo/Headspace), and a compact interactive getting-started checklist.
   - Primary action: Start the first core action (play first session, check off first starter item, or create first record).
   - Next: Transitions cleanly into the main app shell.

### Role: Invited Teammate (joining an existing workspace)

1. **Invite landing & verify**
   - Shows top to bottom: workspace identity card ("You're invited to join Acme on Linear/Notion") with inviter avatar and assigned role, sign-in options matching workspace policy (SSO/Google/email code), and primary "Accept invite" CTA.
   - Primary action: Authenticate and accept.
   - Next: Skips workspace creation and billing steps, runs only personal profile/theme preferences (1–2 screens), and lands directly in the shared team workspace.

## States

- **Empty**
  - First-time entry before any selection: continue CTA stays disabled on required single-question steps (e.g., Spotify "Pick at least 3 artists" counter showing 0/3) until minimum input is met, while optional steps expose a clear "Skip".
  - Landing screen after onboarding avoids a blank canvas by pre-seeding starter templates, sample issues, or recommended content.
- **Waiting**
  - Verification code dispatch shows a cooldown countdown before "Resend code" activates (Notion, Linear).
  - Workspace provisioning or feed personalization ("Building your workspace…" / "Tuning your recommendations…") shows brief progress feedback rather than a frozen button.
- **Error**
  - Wrong or expired verification code highlights the code input with an inline message and offers one-tap resend.
  - Unavailable workspace URL slug (Linear) or invalid email format validates inline before submission and suggests an available alternative.
- **Refusal**
  - Email already registered (routes smoothly to sign-in instead of dead-ending), domain restricted to enterprise SAML SSO (Linear/Notion directs user to their identity provider), expired/revoked invite link (explains the link is no longer valid and prompts to request a new one), or OS notification permission denied (gracefully continues without blocking onboarding).
- **Success**
  - Account verified / workspace created: brief celebratory confirmation or immediate transition into the seeded workspace with the first-run checklist active; on deferred signup (Duolingo), confirms that trial progress and streak are now saved.

## Where apps differ and why

- **Account creation timing — OPTION**: A: Deferred signup after completing a personalization quiz and first mini-lesson (Duolingo), fits consumer habit/learning apps where proving value first boosts registration conversion; B: Upfront passwordless email code or SSO before setup (Notion, Linear), fits workspace and team tools that must provision a tenant, check existing org SSO, or attach an invite immediately.
- **Authentication method — OPTION**: A: Passwordless email magic code / OTP + OAuth/SAML SSO (Notion, Linear), fits modern SaaS to eliminate password fatigue and typos; B: Social + email/phone + demographic fields (Spotify), fits consumer media apps with age-gated or region-licensed catalogs.
- **Personalization input pattern — SLOT (`collection`)**: A: Stacked descriptive choice cards for goals, use cases, and skill levels (Duolingo, Notion, Headspace), fits 2–5 semantic options that benefit from a short subtitle; B: Visual multi-select thumbnail grid with minimum-pick counter (Spotify artist picker), fits taste-seeding catalogs; C: Structured form fields + segmented controls for workspace URL, data region, and theme (Linear), fits B2B workspace provisioning.
- **Habit & notification priming — OPTION**: A: Routine-anchored reminder question ("after morning coffee") prior to OS permission prompt (Headspace, Duolingo), fits daily-habit apps where cold OS prompts get denied; B: No notification prompt during onboarding (Notion, Linear), fits desktop/work tools where utility drives return visits.
- **First-value landing — SLOT (`collection` / `highlight`)**: A: Interactive starter checklist / sample issues embedded in the real workspace (Notion, Linear), fits complex productivity tools to defeat the blank-page problem; B: Immediate guided first session or playable feed (Duolingo, Headspace, Spotify), fits media and learning apps.

## Slot alternatives (mapped to our catalog)

### Step 1: Welcome & entry
- `highlight`
  - `Hero` (`emphasis: hero`, `media: cover`, `aspect: wide`) — warm brand illustration or value-proposition headline; on desktop SaaS (Godly, Refero), often arranged as a split-screen pairing a dynamic brand visual with a clean minimal form column (Headspace, Duolingo, Spotify).
  - `Card` (`emphasis: normal`, `lead: avatar`, `detail: full`) — workspace invite preview for Invited Teammates showing org name, inviter, and role (Notion, Linear).
- `actions`
  - `SignInOptions` (`emphasis: normal`, `labels: all`) — Apple, Google, Email, Phone provider buttons with "or" divider prioritized above manual email entry to cut signup friction (Notion, Linear, Spotify, Mobbin).
  - `Button` (`emphasis: hero`) — single "Get started" CTA for value-first deferred signup, paired with a quiet secondary "I already have an account" button (Duolingo, Headspace).

### Step 2: Authenticate & verify
- `header`
  - `Steps` (`emphasis: quiet`, `labels: none`) — progress bar/dots across the onboarding sequence (Duolingo, Notion, Linear, Headspace).
  - `Header` (`emphasis: normal`, `detail: brief`) — clear step title ("Check your email") (Notion, Linear).
- `collection`
  - `Field` (`detail: full`, `labels: key`) — email or phone input when entering credentials directly (Notion, Linear, Spotify).
  - `MISSING:VerificationCode` (already proposed in G1; verified in Notion and Linear) — segmented 4–6 digit OTP/magic-code input with auto-advance, paste support, error state, and resend cooldown timer; cannot be expressed cleanly with single-line `Field`.
- `context`
  - `Banner` (`emphasis: quiet`, `tone: neutral`, `detail: brief`) — SSO redirect notice or "Code sent to name@company.com" reassurance (Notion, Linear).
- `actions`
  - `Button` (`emphasis: hero`) — "Continue" / "Verify" (all).

### Step 3: Personalization, workspace & reminder setup
- `header`
  - `Steps` (`emphasis: quiet`, `labels: key`) — linear progress bar or dots showing how short the setup is (Duolingo, Headspace, Notion, Linear).
- `collection`
  - `Choice` (`arrange: rows`, `detail: full`, `lead: icon`, `trail: check`) — single- or multi-select cards with explanations for goals, use cases, daily targets, and routine anchors (Duolingo, Notion, Headspace).
  - `List` (`arrange: rows`, `lead: icon`, `trail: value`) — searchable/scrollable list of languages or domains with social-proof learner counts (Duolingo).
  - `People` (`arrange: grid`, `media: thumb`, `aspect: square`, `trail: check`) or `Gallery` (`arrange: grid`, `aspect: square`) — visual multi-select artist/creator grid to seed recommendations (Spotify).
  - `Field` (`arrange: rows`, `detail: full`, `labels: key`) + `Segmented` (`emphasis: normal`, `labels: all`) — workspace name, URL slug, data region, and Dark/Light/System theme selector (Linear, Notion).
  - `Profile` (`emphasis: normal`, `lead: avatar`, `detail: brief`) + `Field` (`labels: key`) — display name and avatar upload (Notion, Linear).
- `context`
  - `Banner` (`emphasis: quiet`, `tone: neutral`, `detail: brief`) — anxiety-reducing microcopy ("You can change your goal or theme anytime") (Duolingo, Linear).
  - `Progress` (`emphasis: quiet`, `figures: exact`) — minimum-selection progress bar ("Pick 3 or more artists: 2/3") (Spotify).
- `actions`
  - `Button` (`emphasis: hero`) — "Continue" (disabled until required choice is made) plus quiet "Skip" `Button` on optional steps (all).

### Step 4: Optional team invite
- `header`
  - `Steps` (`emphasis: quiet`, `labels: none`) — final setup step indicator (Notion, Linear).
- `collection`
  - `MISSING:InviteLinkBar` (already proposed in G1; verified in Notion and Linear) — shareable workspace invite URL with one-tap copy, role/expiry metadata, and reset control; `Field` + `Actions` cannot bind the copy-and-rotate invite contract cleanly.
  - `Field` (`detail: full`, `labels: key`) + `Chips` (`arrange: strip`, `emphasis: quiet`) — email entry list with role chips (`Admin`, `Member`, `Guest`) (Linear, Notion).
  - `social:Invite` (`detail: brief`) — lightweight consumer referral/invite prompt when inviting friends rather than workspace teammates (Duolingo).
- `actions`
  - `Button` (`emphasis: hero`) — "Send invites" paired with a quiet "I'll do this later" `Button` (Notion, Linear).

### Step 5: First-value handoff
- `highlight`
  - `Success` (`emphasis: hero`, `tone: good`) — brief workspace-ready or progress-saved confirmation (Linear, Duolingo).
  - `Streak` (`emphasis: normal`, `tone: good`) — Day 1 streak milestone after a deferred-signup first lesson (Duolingo).
- `collection`
  - `Checklist` (`arrange: rows`, `lead: check`, `detail: brief`) — interactive getting-started tasks or starter issues inside the live workspace (Notion, Linear).
  - `Progress` (`emphasis: quiet`, `figures: short`) — setup completion bar above the starter checklist (Notion).
- `actions`
  - `Button` (`emphasis: hero`) — "Start first lesson" / "Open workspace" / "Start listening" (all).

## Motion

- **Step progression & progressive disclosure**: Progress bar expands organically across short onboarding questions while illustrations or typography morph smoothly between feature highlights, making multi-step sequences feel shorter (`ring_fill` fits circular readiness/goal progress; `none` for horizontal step-bar fill and cross-fade/morph transitions observed on 60fps.design and Godly).
- **Interactive walkthrough & choice feedback**: Tapping a goal card or artist tile gives crisp selection feedback (scale/check pop) before enabling the primary CTA, and gesture-driven previews let users try a core mechanic before committing (`none`).
- **Verification & setup completion**: Submit button smoothly morphs into a loading spinner during code verification or workspace provisioning, then resolves into a checkmark completion burst (`check_burst` fits the verified/ready milestone confirmation observed on 60fps.design).
- **First-lesson / habit commitment**: Completing the first deferred-signup mini-lesson and starting a Day 1 streak (`streak_flame` fits Duolingo-style streak ignition; `count_up` fits XP or personalized-feed match counts).
- **Refusal / invalid code**: Brief inline error state (or subtle horizontal shake on code slots) without jarring full-screen motion (`none`).

## Copy patterns

- **Titles**: "Welcome", "Check your email", "What brings you here?", "Set a daily goal", "Create your workspace", "Invite your team".
- **Primary action labels**: "Get started", "Continue", "Verify code", "Create workspace", "Send invites", "Skip for now".
- **Reassurance lines**: "You can always change this later.", "No password needed—we'll send a one-time code.", "Takes less than a minute."
- **Empty / minimum-pick lines**: "Pick at least 3 favorites to tune your home feed.", "Choose a daily pace to continue."
- **Waiting lines**: "Sending your code…", "Setting up your workspace…", "Resend code in 30s".
- **Refusal lines**: "That code has expired. Request a fresh one below.", "This workspace URL is already taken—try another.", "Your organization uses SSO. Continue with your company login."

## Edge cases

- **Existing account discovered mid-signup**: If a user enters an email that already has an account, seamlessly pivot to verification/sign-in instead of showing a dead-end "Email already taken" error.
- **Deferred signup abandonment & merge**: When a user completes lessons before signing up (Duolingo) and then logs into an *existing* account, the flow must cleanly handle merging or discarding guest session progress.
- **Email code deliverability & paste**: Users copy OTP codes from mail/SMS or click a magic link in another browser; `VerificationCode` must accept full-string paste, handle autofill, and clearly allow editing a mistyped email address.
- **Enterprise SSO / domain capture**: Entering a corporate email whose domain enforces SAML SSO (Linear, Notion) should automatically hide password/code entry and route directly to the company identity provider.
- **Invite link expiry & wrong-account acceptance**: Clicking a team invite while signed into a personal account must show which email is active and allow switching accounts before accepting.
- **Permission priming**: Asking for OS notification permissions cold on launch causes high denial rates; apps like Headspace and Duolingo ask for a preferred habit anchor first and trigger the OS dialog only after the user opts in.
