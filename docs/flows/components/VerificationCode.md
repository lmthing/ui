# VerificationCode

## What it is

A segmented one-time verification code input (typically 4–8 character slots, defaulting to 6 digits) bound to a specific delivery destination (email, phone, or nearby device), with paste-to-fill, resend cooldown timer, and inline error feedback.

## Where it is seen

| App | Platform | Source URL | Usage |
| --- | --- | --- | --- |
| Slack | Web, Desktop, iOS, Android | https://slack.com/help/articles/212675257-Join-a-Slack-workspace | 6-character magic confirmation code sent to email during workspace invite acceptance. |
| Notion | Web, Desktop, iOS, Android | https://www.notion.com/help/guides/who-should-be-a-workspace-member-who-should-be-a-guest | Temporary one-time login/verification code sent to email when accepting an invitation. |
| Apple Family Sharing | macOS, iOS | https://support.apple.com/en-ie/guide/mac-help/mh2fd47a0f16/mac | Nearby-device verification code entered to confirm an in-person family invitation. |

## Why nearest existing components and shared axes do not work

* **`Field` (Core):** Single free-form text input. It lacks fixed-length segmented slots, automatic single-character focus advance/backspace, full-code clipboard paste splitting, OS SMS/email OTP autofill hint (`one-time-code`), destination binding, and resend cooldown timer semantics.
* **`SignInOptions` (Core):** Chooses an authentication provider (Apple, Google, email); it does not collect a one-time verification code.
* **`Timer` (Core):** Standalone countdown clock; cannot coordinate digit entry with a resend cooldown lock.
* **Shared variant axes:** No shared axis turns a generic `Field` into a segmented OTP entry with resend cooldown and destination verification.

## Data contract

* **Required fields:**
  * `destination`: settled masked or explicit target where the code was sent (`string`, e.g., `"maya@clinic.org"`, `"+1 ••• 4829"`, or `"Organizer's iPhone"`)
  * `length`: fixed number of code slots (`number`, integer `4..8`, default `6`)
  * `charset`: `"numeric" | "alphanumeric"` (default `"numeric"`)
* **Optional fields:**
  * `resendCooldownSec`: remaining seconds before `Resend code` is enabled (`number`, `>= 0`)
  * `expiresInSec`: optional code expiry countdown (`number`, `> 0`)
  * `canChangeDestination`: whether the user can go back to edit email/phone (`boolean`)
* **Settled data requirement:** `destination` and `length` must be settled from the active verification challenge; `resendCooldownSec` must reflect real host rate-limiting state rather than a fabricated timer.
* **When it must NOT be offered:**
  * When authentication uses SSO/passkey/OAuth without a one-time code challenge.
  * When no verification challenge has been dispatched to a known destination.

## Placement and pick line

* **Placement:** Core (`packages/ui/src/components/VerificationCode.tsx`) — cross-domain verification primitive used in invitations, sign-in, account recovery, payment 3DS/SCA, and device pairing.
* **Pick:** Enter a fixed-length one-time verification code sent to a specific email, phone, or device, with paste support and resend cooldown. Not a general text field (`Field`) or provider chooser (`SignInOptions`).

## Slots

* `collection` / `facts` (primary body of the Identity Verification step)
* `actions` (paired with resend / change-destination secondary links)

## Research records that use it

* [invite_accept.md](../research/invite_accept.md)

## States, motion and accessibility

* **States:**
  * `empty`: empty segmented slots with first slot focused, destination line above, and `Resend code` button (disabled with live countdown if `resendCooldownSec > 0`).
  * `filled`: all slots populated; submits automatically or enables the primary `Verify` button.
  * `waiting`: locks input slots and displays inline verifying status without clearing entered digits.
  * `error`: highlights slots in `bad` tone, displays specific reason (`Code expired` vs. `Incorrect code`), clears or selects for fast re-entry, and keeps `Resend code` accessible.
  * `success`: brief verified confirmation before advancing to the next step.
* **Motion:** `KitMotion` `cue="error"` horizontal shake on invalid code (suppressed in reduced motion, replaced by instant `bad` tone border + message); `fast` focus highlight on active slot. No signature animation.
* **Accessibility:** Uses `autocomplete="one-time-code"` / `textContentType="oneTimeCode"` for OS autofill; exposes one coherent input label (`"6-digit verification code sent to maya@clinic.org"`) so screen readers do not announce six unrelated text boxes; announces invalid code and resend availability politely via `aria-live`.
