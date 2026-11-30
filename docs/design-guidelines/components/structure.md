# Structure

- **Anatomy:** Host-owned `ScreenShell` puts the title, contextual Back and up to two named actions above content, place tabs below it, and a grabber and Close on sheets. `SectionTitle` sits next to its content; `Steps` names the current step in a sequence.
- **States:** Test root, pushed screen, selected peer, available Back, first/middle/last step, and long tab and scope labels. A preview that cannot navigate looks noninteractive.
- **Variants:** Keep the shell’s targets and labels stable across themes, show one selected place, and use code-supplied badges for real counts. Use a quiet SectionTitle rather than another hero.
- **Motion:** Fix the navigation rail on peer changes. On ordered navigation, use the host transition and restore trigger/scroll on return. Step labels change without moving the surrounding controls; reduced motion commits immediately.
- **Do / don't:** Show “Vaccinations · North clinic” once. Do not repeat it in a banner or reuse a tab for a one-off action. Never use “Step 2” for unrelated tabs.
