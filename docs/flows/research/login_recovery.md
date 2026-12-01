# Login & Account Recovery (login_recovery)

Job: Authenticate a returning user or verify identity through fallback factors to restore access when primary credentials fail or are lost. Roles: Returning user (self-service), Workspace admin (exception-path fallback when user loses email/SSO access).

## References

| App | Platform | Source URL | What we looked at |
|---|---|---|---|
| Google Account | Web, iOS, Android | https://support.google.com/accounts/troubleshooter/2402620 | Account recovery steps (`accounts.google.com/signin/recovery`), trusted-device heuristics, backup verification codes, and "Try another way" fallback chain |
| Apple Account | Web, iOS, macOS | https://iforgot.apple.com | Password reset and multi-day Account Recovery flow, trusted device/phone verification, recovery wait-time status check, and passkey sign-in (`support.apple.com`) |
| GitHub | Web, iOS, Android | https://github.com/login and https://apps.apple.com/app/id1477376905 | Password + 2FA challenge, "More options" switcher (passkey, hardware key, GitHub Mobile approval, 2FA recovery codes), and hard lockout / email-unlink refusal policy (`docs.github.com`) |
| Slack | Web, Desktop, iOS, Android | https://slack.com/signin and https://apps.apple.com/app/slack/id618783545 | Password-free email confirmation code sign-in, password reset via confirmation code, and workspace-admin escalation when email access is lost (`slack.com/help`) |
| Refero & Mobbin (Login & Auth patterns) | iOS, Android, Web | https://refero.design and https://mobbin.com | Cross-app authentication flows: minimal modal vs. split-screen login layouts, one-tap SSO stacks (Google, Apple, Passkey), single-digit OTP boxes with resend countdowns, and "Check your inbox" deep-link screens |
| 60fps.design & Godly (Auth motion) | iOS, Web | https://60fps.design and https://godly.website | Real-product auth micro-interactions: floating-label focus glide, password visibility eye morph, password-to-biometric handoff, button-to-spinner-to-checkmark morph, and horizontal error shake |

## Common flow

### Role: Returning user (self-service)

1. **Identify account**
   - Top to bottom: Brand/flow header, single identifier input (email, phone, or username), primary submit button, secondary federated/passkey sign-in shortcuts (Google, Apple, SSO, passkey), and a "Can't sign in?" / "Forgot password?" entry link.
   - Primary action: Continue / Sign in with email or passkey.
   - Next: Branches to primary credential challenge (step 2) or directly to recovery factor selection (step 3) if the user tapped recovery.

2. **Primary authentication challenge**
   - Top to bottom: Back button with recognized account chip/email summary, password field or OS passkey biometric prompt (or email confirmation code input in passwordless flows like Slack), "Forgot password?" / "Use another method" link, primary submit action.
   - Primary action: Verify / Sign in.
   - Next: If single-factor or passkey succeeds, lands in the app; if 2FA is enabled, advances to second-factor challenge (step 3); if forgotten, enters recovery chain (step 3).

3. **Verification / recovery challenge (adaptive fallback)**
   - Top to bottom: Step indicator or back header, masked destination summary (e.g. email, phone ending in `••89`, or trusted device name), factor-specific input (6-digit confirmation code, authenticator OTP, recovery code, or trusted-device tap prompt), resend timer / "Try another way" switcher, primary verify button.
   - Primary action: Verify code / Confirm on device.
   - Next: If standard sign-in 2FA succeeds, lands in the app (step 5); if recovering a lost password, advances to credential reset (step 4); if no trusted factor is reachable, enters delayed recovery hold (Apple) or terminal refusal (GitHub).

4. **Reset credentials (recovery branch)**
   - Top to bottom: Header, new password input with visibility toggle, live requirements checklist (e.g. minimum 8 characters, complexity), optional "Sign out other sessions" toggle, primary save button.
   - Primary action: Save new password / Reset password.
   - Next: Transitions to recovery confirmation and authenticated session hand-off (step 5).

5. **Access restored confirmation**
   - Top to bottom: Success confirmation indicator, brief summary of restored access and any security side effects (e.g. other sessions signed out, recovery code consumed), optional prompt to add a passkey or regenerate recovery codes, primary button to continue into the app.
   - Primary action: Continue to app / Review security settings.
   - Next: Enters the authenticated workspace or home screen.

### Role: Workspace admin (exception-path fallback)

1. **Receive locked-out user request**
   - Top to bottom: Out-of-band or internal helpdesk context, user identity lookup, account status card showing locked email/SSO/2FA state.
   - Primary action: Update user email or reset workspace 2FA/SSO binding.
   - Next: User re-runs self-service step 1 with the updated email or freshly reset factor.

## States

- **Empty**
  - *Returning user*: Identifier field is focused with clear format hint (email, phone, or username); alternative sign-in options sit below a quiet divider without pre-filled noise.
  - *Workspace admin*: Search input awaiting member email or name to locate the locked account.
- **Waiting**
  - *Returning user*: Short waits (code delivery, passkey handshake, credential check) disable the primary button with an inline progress indicator and show a resend cooldown countdown on OTP screens. Long waits (Apple Account Recovery) switch to a persistent status screen showing the estimated unlock date/time, the reachable phone number, and explicit instructions not to submit duplicate requests.
  - *Workspace admin*: Confirmation spinner while propagating email or 2FA reset to the identity provider.
- **Error**
  - *Returning user*: Inline field-level error for malformed identifier, wrong password, expired/incorrect OTP, or weak new password; keeps the user on the same step without clearing the recognized account context. Rate-limit errors show a clear cooldown message rather than a generic failure.
  - *Workspace admin*: Inline validation error if the replacement email is already bound to another workspace member.
- **Refusal**
  - *Returning user*: Hard security refusal when all recovery factors are exhausted (GitHub: explains that support cannot override 2FA and offers the "Unlink email" escape hatch) or when automated risk heuristics reject an unrecognized device/network (Google: advises retrying from a familiar device and Wi-Fi).
  - *Workspace admin*: Refusal banner when an organization's SSO/IdP policy prohibits local email or password overrides, pointing the admin to the external identity provider.
- **Success**
  - *Returning user*: Clear confirmation that access is restored (and whether a one-time recovery code was consumed or other devices were signed out), followed by a single primary hand-off into the app or security review.
  - *Workspace admin*: Confirmation banner that the member's email or 2FA factor was reset and a fresh recovery prompt has been dispatched.

## Where apps differ and why

- **Passwordless confirmation code vs. password-first challenge — OPTION**
  - A: Send an email confirmation code as the default sign-in path (Slack), fits when users belong to multiple workspaces and password fatigue causes high drop-off.
  - B: Prompt for password or passkey first, falling back to email/SMS/recovery codes only on failure (Google, Apple, GitHub), fits when accounts hold high-value cross-service data and phishing-resistant factors are preferred.
- **Identifier-first two-step split vs. combined credential form — OPTION**
  - A: Ask for identifier alone on step 1, then route dynamically to SSO, passkey, or password on step 2 (Google, Apple, Slack), fits when enterprise SSO or passkeys determine the auth method per account.
  - B: Show username/email and password together on one screen with passkey as a secondary button (GitHub), fits when most users have local credentials and password managers autofill both fields at once.
- **Delayed security cooldown vs. strict lockout on lost factors — OPTION**
  - A: Place unverified recovery requests into a multi-day automated waiting period with status tracking and cancellation if the account is used elsewhere (Apple), fits consumer ecosystems where losing all data is catastrophic and legitimate owners can wait out an attacker.
  - B: Refuse manual recovery outright and offer only email unlinking so the user can start fresh (GitHub), fits developer/enterprise platforms where social-engineering risk outweighs account-recovery convenience.
- **Method switcher placement on challenge screen — SLOT (`related` vs. `actions`)**
  - A: Inline "More options" / "Try another way" link that opens a full list of alternate factors (GitHub, Google), fits when accounts can have 3+ registered factors (passkey, hardware key, mobile push, OTP, recovery code).
  - B: Primary sign-in option list displayed upfront on step 1 (Slack, Apple), fits when federated providers (Google/Apple/SSO) are co-equal entry points.
- **Recovery progress communication — SLOT (`header` vs. `facts`)**
  - A: Minimal single-step header without a step count (Google, Slack), fits adaptive flows whose total length varies based on device trust and risk scoring.
  - B: Explicit countdown/status card with target date and rules while waiting (Apple Account Recovery), fits asynchronous multi-day recovery where users return repeatedly to check status.

## Slot alternatives (mapped to our catalog)

### Step 1: Identify account
- `header`
  - `Header` (`emphasis=normal`, `detail=brief`, `media=icon`) — standard centered or left-aligned sign-in title; Google, GitHub, Slack.
  - `Hero` (`emphasis=hero`, `detail=brief`, `media=icon`) — branded welcome treatment on mobile first-launch; Apple, Slack mobile.
- `highlight`
  - `Field` (`emphasis=normal`, `labels=all`, `detail=full`) — single identifier input (email/phone/username) in identifier-first flows; Google, Apple, Slack.
  - `Card` (`emphasis=normal`, `detail=full`) containing paired `Field` rows — combined username + password form; GitHub.
- `related`
  - `SignInOptions` (`arrange=rows`, `lead=icon`, `emphasis=quiet`) — federated SSO, Google, Apple, or passkey buttons below a divider; modern SaaS web layouts (Refero, Godly) often pair this clean single-column auth stack inside a centered card or split-screen layout to minimize cognitive friction; Slack, GitHub, Apple.
- `actions`
  - `Actions` (`arrange=rows`, `emphasis=normal`) — primary "Continue" `Button` + quiet "Can't sign in?" / "Forgot password?" link; Google, Apple, GitHub, Slack.
- `context`
  - `Banner` (`tone=warn|bad`, `detail=brief`, `lead=icon`) — shown only on session expiry, lockout warning, or network error; Google, GitHub.

### Step 2: Primary authentication challenge
- `header`
  - `Header` (`emphasis=normal`, `detail=brief`, `lead=icon`) — back navigation + challenge title; Google, Apple, Slack.
- `summary`
  - `Profile` (`detail=brief`, `media=thumb`, `emphasis=quiet`) — recognized account chip (avatar + email) so the user can verify they are signing into the right account or switch; Google, Apple.
  - `KeyValue` (`detail=brief`, `labels=key`) — compact masked email/username line when no avatar is loaded; GitHub, Slack.
- `highlight`
  - `Field` (`emphasis=normal`, `labels=all`, `detail=full`) — password input with visibility toggle; Google, GitHub, Apple.
  - `MISSING:VerificationCode` — 6-digit segmented confirmation code input with paste-to-fill, auto-advance, and resend cooldown timer; Slack (email code), Google (SMS/email OTP), Apple (6-digit trusted-device code), GitHub (TOTP). Cannot be cleanly expressed by a single `Field` because it binds a fixed-length code array, per-slot focus progression, and resend countdown state.
- `related`
  - `Choice` (`arrange=rows`, `lead=icon`, `trail=chevron`, `emphasis=quiet`) — "Try another way" / "More options" factor picker (passkey, hardware key, recovery code); GitHub, Google.
  - `SignInOptions` (`arrange=rows`, `lead=icon`, `emphasis=quiet`) — quick pivot to passkey or mobile approval; GitHub, Apple.
- `actions`
  - `Actions` (`arrange=rows`, `emphasis=normal`) — primary "Sign in" / "Verify" button + secondary "Forgot password?" / "Use another method" trigger; all 4 apps.

### Step 3: Verification / recovery challenge (and waiting hold)
- `header`
  - `Header` (`emphasis=normal`, `detail=brief`) — recovery step title; Google, Apple, GitHub.
  - `Steps` (`detail=brief`, `labels=key`) — used only when the recovery path has a fixed, known sequence; optional in linear resets.
- `summary`
  - `Banner` (`tone=neutral|warn`, `detail=full`, `lead=icon`) — destination hint ("Code sent to a•••@example.com") or Apple's multi-day recovery guidance; Slack, Apple, Google.
- `highlight`
  - `MISSING:VerificationCode` — OTP / confirmation code entry with resend countdown; Google, Apple, Slack, GitHub.
  - `Field` (`emphasis=normal`, `labels=all`, `detail=full`) — longer alphanumeric 2FA recovery code input or reachable phone number input; GitHub, Apple.
  - `Timer` (`emphasis=hero`, `figures=exact`, `detail=full`) — remaining wait duration during delayed account recovery; Apple Account Recovery.
- `facts`
  - `KeyValue` (`detail=full`, `labels=all`, `group=none`) — recovery status metadata (reachable phone, expected ready date, device guidance); Apple.
  - `Checklist` (`lead=icon`, `detail=brief`, `tone=neutral`) — tips for improving recovery odds (familiar device, familiar Wi-Fi, check spam); Google, Slack.
- `related`
  - `List` (`arrange=rows`, `lead=icon`, `trail=chevron`, `detail=brief`) — list of alternate recovery factors ("Try another way"); Google, GitHub.
- `actions`
  - `Actions` (`arrange=rows`, `emphasis=normal`) — primary "Verify" / "Check status" button + secondary "Resend code" or "Try another way"; all 4 apps.

### Step 4: Reset credentials
- `header`
  - `Header` (`emphasis=normal`, `detail=brief`) — "Create a new password"; Google, Apple, Slack.
- `highlight`
  - `Field` (`emphasis=normal`, `labels=all`, `detail=full`) — new password (and optional confirm password) input; Google, Apple, Slack.
- `facts`
  - `Checklist` (`lead=check`, `tone=good|neutral`, `detail=brief`) — live password rules (length, character classes) ticking off as the user types; Apple, Google, Slack.
  - `Progress` (`emphasis=quiet`, `tone=bad|warn|good`, `labels=key`) — optional password strength meter; Google, GitHub.
- `actions`
  - `Actions` (`arrange=rows`, `emphasis=normal`) — primary "Save password" button; all 4 apps.

### Step 5: Access restored confirmation (or terminal refusal)
- `highlight`
  - `Success` (`emphasis=hero`, `detail=full`, `tone=good`) — access restored confirmation with summary of side effects; Google, Apple, Slack.
  - `Empty` (`emphasis=normal`, `detail=full`, `tone=bad`, `media=icon`) — terminal lockout refusal screen with clear policy explanation; GitHub.
- `facts`
  - `Banner` (`tone=warn`, `detail=full`, `lead=icon`) — reminder to regenerate used recovery codes or add a passkey; GitHub, Google.
- `actions`
  - `Actions` (`arrange=rows`, `emphasis=normal`) — primary "Continue" button + secondary "Security settings" or "Unlink email" (on refusal); GitHub, Google, Apple.

## Motion

- **Input focus & field feedback**: Floating field labels glide upward smoothly on focus, and password-visibility toggles morph the eye icon cleanly on tap so state changes feel responsive without abrupt jumps (observed on 60fps.design). *Catalog signature:* `none`.
- **Hand-off** (identifier -> challenge -> reset -> app): Fast horizontal slide or crisp cross-fade between steps (or smooth password-to-biometric prompt morph for passkeys/Face ID on mobile) so the user feels forward momentum without losing their place. *Catalog signature:* `none` (standard route transition; no data-viz signature applies).
- **Confirm** (code verified / passkey approved / password saved): Primary submit button smoothly morphs into a circular loading spinner during credential validation, then draws a brief checkmark completion burst before auto-advancing or showing the confirmation screen (observed on 60fps.design and Godly). *Catalog signature:* `check_burst` (on verification/reset confirmation); `timer_spin` (optional on resend cooldown or delayed-recovery status indicator).
- **Refusal** (wrong password, invalid OTP, lockout): Quick horizontal shake on the offending field or code slots paired with an immediate inline error message and haptic feedback on mobile. *Catalog signature:* `none` (micro-interaction shake is outside the 11 named signatures).

## Copy patterns

- **Titles**: "Sign in", "Enter your verification code", "Check your email", "Choose another way to verify", "Create a new password", "Account recovery in progress", "Unable to verify your identity".
- **Primary action labels**: "Continue", "Sign in", "Verify", "Send code", "Save password", "Continue to workspace".
- **Empty / helper lines**: "Enter the email or phone number linked to your account.", "We sent a 6-digit code to your recovery email.", "Use a device and Wi-Fi network you normally sign in from."
- **Waiting lines**: "Checking your details…", "You can request a new code in 30 seconds.", "Your account will be ready for recovery on [date]. Support cannot shorten this wait."

## Edge cases

- **No access to email or phone in a managed workspace**: Self-service cannot recover the account; the flow must surface a clear escalation path instructing the user to contact their workspace admin or IT team (Slack).
- **Spam/firewall blocking confirmation emails**: Provide explicit resend controls with cooldowns plus troubleshooting hints (check spam, allowlist sender domains) without exposing whether an email exists on unauthenticated screens (account enumeration protection).
- **Conflicting device activity during delayed recovery**: Signing into the account on another device during a multi-day recovery wait cancels the recovery request (Apple); the waiting screen must warn the user upfront.
- **Exhausted one-time recovery codes**: If the user signs in with their last recovery code (GitHub), immediately warn them post-login and offer one-click code regeneration so they are not permanently locked out next time.
- **Passkey on a different device**: Support cross-device QR hand-off when the user initiates sign-in on a desktop browser but their passkey lives on a phone (Apple, Google, GitHub).
- **Clock skew / expired codes**: Clearly distinguish between an incorrect code and an expired code, and invalidate prior codes when a new one is requested.
