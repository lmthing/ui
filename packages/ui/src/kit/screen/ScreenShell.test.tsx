import { renderToStaticMarkup } from "react-dom/server";
import { TamaguiProvider } from "tamagui";
import { expect, it } from "vitest";
import { config } from "../../../test/render";
import { presets, themeName, type ThemeChoice } from "../../catalog";
import { KitProvider } from "../provider";
import { ScreenShell, type ScreenShellProps } from "./ScreenShell";

const themes = presets.flatMap(({ id: preset }) =>
  (["light", "dark"] as const).flatMap((mode) =>
    (["comfortable", "compact"] as const).map((density) => ({
      preset,
      mode,
      density,
      accent: "moss" as const,
    })),
  ),
);
const tabs = [
  { icon: "sun", label: "Today", goto: "today" },
  { icon: "leaf", label: "Plants", goto: "plants" },
] as const;

function render(theme: ThemeChoice, props: Omit<ScreenShellProps, "children">) {
  return renderToStaticMarkup(
    <TamaguiProvider config={config} defaultTheme={themeName(theme)}>
      <KitProvider theme={theme}>
        <ScreenShell {...props}>Screen content</ScreenShell>
      </KitProvider>
    </TamaguiProvider>,
  );
}

it.each(themes)("renders stable chrome in $preset/$mode/$density", (theme) => {
  const place = render(theme, { screen: "home", title: "Plants", back: false, present: "page", tabs, at: 1 });
  expect(place).toContain("home/shell/title");
  expect(place.indexOf("home/shell/title")).toBeLessThan(place.indexOf("Screen content"));
  expect(place.indexOf("Screen content")).toBeLessThan(place.indexOf("home/shell/r1/root"));
  expect(place.match(/aria-selected="true"/g)).toHaveLength(1);
  expect(place).not.toContain("home/shell/back");

  const sheet = render(theme, {
    screen: "reminder",
    title: "Reminder",
    back: true,
    present: "sheet",
    actions: [{ icon: "calendar", label: "Change date", address: "action/1" }],
    tabs,
  });
  expect(sheet).toContain("reminder/shell/back");
  expect(sheet).toContain("reminder/shell/close");
  expect(sheet).toContain("reminder/shell/action/1");
  expect(sheet).not.toContain("reminder/shell/action/0");
  expect(sheet).not.toContain('role="tablist"');
});
