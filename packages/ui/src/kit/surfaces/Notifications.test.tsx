import { renderToStaticMarkup } from "react-dom/server";
import { TamaguiProvider, YStack } from "tamagui";
import { expect, it } from "vitest";
import { presets, themeName, type ThemeChoice } from "../../catalog";
import { PartScope } from "../part";
import { KitProvider } from "../provider";
import { config } from "../../../test/render";
import { KitNotificationInbox, KitNotificationMessage, KitNotificationPush } from ".";

const app = { name: "Sample", icon: "leaf" } as const;
const content = { title: "New update", body: null };
const themes = presets.flatMap(({ id: preset }) =>
  (["light", "dark"] as const).map((mode) => ({ preset, mode, accent: "moss" }) satisfies ThemeChoice),
);

it.each(themes)("draws read-only notification surfaces in $preset $mode", (theme) => {
  const html = renderToStaticMarkup(
    <TamaguiProvider config={config} defaultTheme={themeName(theme)}>
      <KitProvider theme={theme}>
        <PartScope screen="test" component="notifications" rev={1} state="filled">
          <YStack position="relative">
            <KitNotificationPush app={app} delivery={{ ...content, id: "sample" }} />
            <KitNotificationInbox title="Inbox" empty="Nothing new" unreadLabel="Unread" rows={[]} />
            <KitNotificationMessage kind="email" app={app} content={content} />
            <KitNotificationMessage kind="sms" app={app} content={content} />
          </YStack>
        </PartScope>
      </KitProvider>
    </TamaguiProvider>,
  );

  for (const label of ["Push notification", "Inbox", "Email mock", "SMS mock"])
    expect(html).toContain(`aria-label="${label}"`);
  expect(html).toContain("Nothing new");
  expect(html).toContain("No email is sent.");
  expect(html).toContain("No text message is sent.");
  expect(html).not.toMatch(/<a\b|<button\b|<input\b|\s(?:href|tabindex|aria-live)=/i);
});
