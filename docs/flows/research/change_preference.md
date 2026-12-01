# Change Preference (change_preference)

Job: Let a user locate, inspect, and modify an app or account setting (toggle, choice, schedule, or range) with immediate clarity on scope, effect, and persistence. Roles: User (self-service), Workspace / device policy owner (optional constraint when an org or OS restricts a preference).

## References

| App | Platform | Source URL | What we looked at |
|---|---|---|---|
| Apple iOS Settings | iOS | https://support.apple.com | Notification settings hierarchy (Lock Screen display style, Scheduled Summary, per-app Allow Notifications toggle, Alerts/Sounds/Badges drill-downs) and HIG Settings principles (`developer.apple.com/design/human-interface-guidelines/designing-for-ios`) |
| Slack | Web, Desktop, iOS, Android | https://slack.com/help and https://apps.apple.com/app/slack/id618783545 | Preferences -> Notifications (trigger level radio choice, desktop/mobile banner toggles, thread replies, keyword list, Do Not Disturb schedule, per-channel exceptions) |
| Notion | Web, Desktop, iOS, Android | https://www.notion.com/help and https://apps.apple.com/app/notion-notes-tasks-ai/id1232780281 | Settings modal with categorized sidebar (Notifications, Appearance: Light/Dark/System, Language & time with RTL mirroring, plus page-level notification overrides) |
| Spotify | iOS, Android, Desktop | https://support.spotify.com and https://apps.apple.com/app/spotify-music-and-podcasts/id324684580 | Settings and privacy -> Media Quality (independent Wi-Fi, cellular, and download quality choices), Data-saving & offline toggles, and Autoplay toggle |
| Refero & Mobbin (Settings & Preferences patterns) | iOS, Android, Web | https://refero.design and https://mobbin.com | Cross-app settings hierarchies: grouped toggle lists, dark-mode/appearance pickers, segmented preference rows, and desktop two-pane settings modals across iOS and web products |
| 60fps.design & Godly (Settings & toggle motion) | iOS, Web | https://60fps.design and https://godly.website | Real-product preference micro-interactions: spring-physics toggle switches with thumb stretch and color interpolation, gliding segmented-control pills, smooth accordion reveals, and backdrop-blur settings modals |

## Common flow

### Role: User (self-service)

1. **Locate preference category**
   - Top to bottom: Settings header, optional search bar to jump directly to a setting, grouped category list (e.g. Notifications, Appearance, Language, Media Quality, Data-saving) with icons, current-value previews, and disclosure chevrons (on desktop, a persistent left category rail beside the active pane).
   - Primary action: Tap a category row (or pick a search match).
   - Next: Opens the preference category screen (step 2).

2. **Inspect & modify preference**
   - Top to bottom: Category header with back navigation (mobile) or section title (desktop), grouped preference rows using the control matched to the data type — switches for booleans (`trail=toggle`), single-select lists or segmented controls for mutually exclusive enums (e.g. Light / Dark / System; Low / Normal / High / Very High / Lossless), drill-down rows for sub-lists (e.g. per-app or per-channel overrides, keywords), and quiet helper descriptions explaining the impact of each option.
   - Primary action: Flip a toggle, pick an option, or drill into a sub-preference (step 3).
   - Next: Simple toggles and radio choices typically apply immediately (auto-save) with instant visual feedback; multi-field schedules or destructive/high-impact changes show an explicit confirmation or Apply action.

3. **Configure nested / scoped override (optional sub-flow)**
   - Top to bottom: Sub-screen header naming the scope (e.g. specific iOS app, Slack channel, or Notion page), master enable/disable toggle at the top, dependent controls below (hidden or disabled when master toggle is off), and optional "Reset to default" action.
   - Primary action: Adjust scoped preference or toggle master switch.
   - Next: Persists immediately and updates the summary value shown on the parent row when navigating back.

### Role: Workspace / device policy owner (optional constraint)

1. **Restrict or pre-configure preference**
   - Top to bottom: Admin/OS policy panel setting mandatory defaults (e.g. OS-level Notifications disabled, or workspace-enforced retention/notification rules).
   - Primary action: Enforce policy.
   - Next: On the user's step 2 screen, the dependent controls appear disabled with a banner linking to the controlling OS or workspace setting.

## States

- **Empty**
  - *User*: Custom exception lists (Slack keywords, channel overrides, muted items) show a quiet empty state explaining what adding an item does and offering a single "Add" action. Search with no matches shows a clean "No matching settings" message.
- **Waiting**
  - *User*: Most preference changes apply optimistically without blocking the UI; if a setting requires server sync or heavy work (e.g. Notion language/RTL switch, Spotify download quality re-indexing), show a subtle inline syncing indicator or brief reload notice.
- **Error**
  - *User*: If an optimistic toggle or selection fails to persist (network drop, server error), revert the control to its previous confirmed state and surface a non-blocking error banner with a "Retry" action so the UI never lies about saved state.
- **Refusal**
  - *User*: Disabled control paired with an inline explanation when a prerequisite is off or a plan/platform limit applies — e.g. Spotify Lossless unavailable on unsupported plans or Web Player not supporting manual audio quality; iOS app notification sub-controls disabled when "Allow Notifications" is off; OS notification permission denied requiring a deep link to system Settings.
- **Success**
  - *User*: Instant visual state change (switch flipped, checkmark moved, theme applied live in Notion, or summary value updated on the parent row). For non-obvious background changes (e.g. email notification frequency), a brief quiet "Saved" toast confirms persistence without interrupting further edits.

## Where apps differ and why

- **Instant auto-save vs. explicit Save button — OPTION**
  - A: Apply and persist every toggle or choice immediately on interaction (Apple iOS Settings, Notion, Spotify, Slack Preferences), fits low-risk reversible preferences where users often tweak several settings in one visit.
  - B: Batch edits behind an explicit "Save" / "Apply" button (legacy web forms or multi-field schedules like custom DND hours), fits preferences with interdependent fields where half-entered state is invalid.
- **Drill-down list hierarchy vs. two-pane sidebar modal — SLOT (`collection` / layout)**
  - A: Stacked drill-down list with `trail=chevron` and current-value labels (`trail=value`) (Apple iOS Settings, Spotify mobile, Slack mobile), fits mobile viewports where one level of hierarchy fits on screen at a time.
  - B: Persistent left category sidebar with right-hand scrollable preference pane inside a modal (Notion desktop, Slack desktop), fits desktop screens where users scan across multiple categories quickly.
- **Inline radio list vs. compact segmented control vs. dropdown — SLOT (`highlight` / `collection`)**
  - A: Compact segmented control or visual cards for 2–3 mutually exclusive options (Apple Lock Screen Count/Stack/List; Light/Dark/System), fits small fixed option sets where side-by-side comparison helps.
  - B: Vertical single-select radio list with helper subtitles (Slack "Notify me about", Spotify Audio Quality with bitrate explanations), fits 3–6 options that need explanatory text (e.g. `~320 kbit/s`).
  - C: Inline dropdown/picker row inside a dense settings pane (Notion Appearance & Language dropdowns), fits long option lists (20+ languages) or dense desktop panes.
- **Master toggle hiding vs. disabling dependent controls — OPTION**
  - A: Collapse/hide dependent controls completely when the master switch is off (Apple iOS "Allow Notifications" hides Alerts/Sounds/Badges), fits mobile screens to eliminate clutter when a feature is disabled.
  - B: Keep dependent controls visible but muted/disabled (some desktop notification panels), fits power-user tools where users want to inspect what a feature offers before enabling it.
- **Global default with scoped overrides vs. single global setting — OPTION**
  - A: Global default plus per-app, per-channel, or per-page overrides (Apple iOS per-app notifications, Slack channel exceptions, Notion page "Follow" menu), fits high-volume tools where one global rule is always too noisy or too quiet.
  - B: Single global preference with no per-item overrides (Spotify Autoplay, Notion Appearance), fits app-wide presentation or playback behavior.

## Slot alternatives (mapped to our catalog)

### Step 1: Locate preference category
- `header`
  - `Header` (`emphasis=normal`, `detail=brief`) — "Settings" or "Preferences" title; Apple iOS, Spotify, Slack, Notion.
- `summary`
  - `Search` (`emphasis=quiet`, `detail=brief`) — instant settings search bar to jump directly to a preference by keyword; Apple iOS Settings, Spotify.
- `collection`
  - `List` (`arrange=rows`, `group=sections`, `lead=icon`, `trail=chevron`, `detail=brief`) — grouped top-level settings categories with section headers; Apple iOS, Spotify, Slack mobile.
  - `List` (`arrange=rows`, `group=sections`, `lead=icon`, `mark=highlight`, `detail=brief`) — left-rail category switcher for desktop settings modals; Notion, Slack desktop.
- `facts`
  - `SectionTitle` (`emphasis=quiet`, `detail=brief`) — separates preference groups (e.g. Account, Notifications, Playback, Data-saving); all 4 apps.

### Step 2: Inspect & modify preference
- `header`
  - `Header` (`emphasis=normal`, `detail=brief`) — category title with back navigation (mobile) or close control (modal); all 4 apps.
- `collection`
  - `List` (`arrange=rows`, `group=sections`, `trail=toggle`, `detail=full|brief`) — boolean preference rows with inline switches and quiet helper subtitles; grouped inset cards separate unrelated settings cleanly on both mobile and web (Apple iOS, Slack, Notion, Spotify, Refero).
  - `Choice` (`arrange=rows`, `trail=check`, `detail=full`) — mutually exclusive radio options with explanatory subtitles (e.g. Spotify Audio Quality tiers, Slack notification trigger levels); Spotify, Slack.
  - `Segmented` (`emphasis=normal`, `labels=all`) — 2–3 compact mutually exclusive visual/mode options (e.g. Light / Dark / System; Count / Stack / List) with a sliding active pill; Apple iOS, Notion, Refero.
  - `List` (`arrange=rows`, `group=sections`, `trail=value`, `detail=brief`) — rows showing current selection that open a picker or sub-screen (e.g. Language, Wi-Fi quality, Scheduled Summary); Apple iOS, Notion, Spotify.
  - `Scale` (`emphasis=normal`, `labels=key`, `figures=exact`) — stepped or continuous range preferences (e.g. crossfade duration, text size); Spotify, Apple iOS.
- `facts`
  - `Banner` (`tone=warn|neutral`, `detail=full`, `lead=icon`) — explains OS permission blocks, plan/platform restrictions (e.g. Web Player audio quality), or RTL/restart effects; Spotify, Apple iOS, Notion.
  - `Note` (`emphasis=quiet`, `detail=brief`) — footer caption beneath a grouped section explaining how the group behaves; Apple iOS Settings, Slack.
- `related`
  - `Chips` (`arrange=strip`, `overflow=all`, `detail=brief`) — active days for Do Not Disturb or custom notification keywords; Slack.
  - `List` (`arrange=rows`, `trail=chevron`, `detail=brief`) — links to scoped overrides (per-channel exceptions, per-app rules); Slack, Apple iOS.
- `context`
  - `Banner` (`tone=good|bad`, `detail=brief`, `lead=icon`) — transient "Saved" confirmation or rollback error with Retry; Notion, Slack.

### Step 3: Configure nested / scoped override (optional sub-flow)
- `header`
  - `Header` (`emphasis=normal`, `detail=brief`, `lead=icon`) — scoped target name (app, channel, or page); Apple iOS, Slack, Notion.
- `highlight`
  - `List` (`arrange=rows`, `trail=toggle`, `emphasis=normal`) — master enable/disable toggle for the scoped target; Apple iOS, Slack.
- `collection`
  - `List` (`arrange=rows`, `group=sections`, `trail=toggle|value`, `detail=brief`) — dependent controls revealed or enabled when the master switch is on; Apple iOS, Slack.
  - `Choice` (`arrange=rows`, `trail=check`, `detail=brief`) — scoped level override ("All comments", "Mentions only", "Off"); Notion, Slack.
- `actions`
  - `Actions` (`arrange=rows`, `emphasis=quiet`) — optional "Reset to default" or "Remove override" button (`tone=bad`); Slack, Apple iOS.
- `context`
  - `Sheet` (`emphasis=normal`, `detail=brief`) — confirmation sheet only for destructive or heavy preference actions (e.g. Clear downloads/cache, Reset all preferences); Spotify, Apple iOS.

## Motion

- **Hand-off** (category list -> detail screen, settings modal, or master toggle revealing dependent rows): Standard horizontal push/pop on mobile drill-downs; desktop settings modals scale up smoothly with a subtle backdrop blur; master toggles expand dependent preference rows via an eased accordion height reveal so the layout shift feels anchored (observed on 60fps.design). *Catalog signature:* `day_unfold` (optional when expanding a collapsed group of dependent preference rows); otherwise `none`.
- **Confirm** (toggle flipped, option selected, theme changed): Tactile spring-physics switch thumb (with subtle stretch and smooth track color interpolation, or icon morph like sun-to-moon for dark mode), gliding active pill on segmented controls, and immediate live preview (e.g. Notion Light/Dark switch) with no heavy celebration modal (observed on 60fps.design and Godly). *Catalog signature:* `none` (or `check_burst` only if an explicit Save/Apply step completes a multi-field batch).
- **Refusal** (failed sync rollback or restricted option): Toggle smoothly snaps back to its prior confirmed position paired with a brief error banner; disabled options stay inert. *Catalog signature:* `none`.

## Copy patterns

- **Titles**: "Settings", "Preferences", "Notifications", "Appearance", "Media Quality", "Data-saving and offline", "Language & time".
- **Primary action labels**: Direct control labels rather than generic buttons ("Allow Notifications", "Data saver", "Autoplay", "Use system setting"); explicit actions only when needed ("Add keyword", "Reset to default", "Open system settings").
- **Empty / helper lines**: "No channel exceptions yet. Overrides you add will appear here.", "Reduce data usage by lowering audio quality and hiding canvas visuals.", "Receive alerts only for direct messages, @mentions, and your keywords."
- **Waiting / status lines**: "Saving preference…", "Updating language…", "Changes take effect immediately."
- **Refusal / constraint lines**: "Managed by your device settings. Turn on notifications in System Settings first.", "Audio quality cannot be changed in the web player."

## Edge cases

- **OS permission mismatch**: An in-app "Push notifications" toggle can be ON while the OS-level permission is OFF; detect this and show a prominent warning banner with a deep link to system Settings rather than silently dropping notifications.
- **Optimistic update failure**: Auto-saved toggles must roll back cleanly if the API rejects or times out, and clearly inform the user so they aren't left believing a privacy or notification change took effect.
- **Conflicting / coupled preferences**: Enabling "Data Saver" (Spotify) implicitly overrides audio quality and image loading; clearly indicate which dependent settings are overridden and restore prior values when Data Saver is turned off.
- **Layout-shifting preferences**: Switching to an RTL language (Notion: Arabic, Hebrew) or changing theme/font size mutates the entire app shell live; preserve scroll position and current settings pane so the user isn't disoriented.
- **Platform-specific vs. account-synced preferences**: Clarify which settings sync across all devices (e.g. Slack notification trigger level, Notion email digests) versus which apply only to the current device (e.g. Spotify cellular streaming quality, iOS Lock Screen style).
- **Offline edits**: Allow local-only preferences (theme, offline mode) to change offline, while queueing or clearly flagging account-synced preferences that require connectivity.
