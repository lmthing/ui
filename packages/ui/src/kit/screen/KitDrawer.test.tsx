import { renderToStaticMarkup } from "react-dom/server";
import { TamaguiProvider } from "tamagui";
import { expect, it } from "vitest";
import { config } from "../../../test/render";
import { KitProvider } from "../provider";
import { ScreenShell } from "./ScreenShell";

const drawer = {
  open: true,
  onOpen() {},
  onClose() {},
  appName: "Sample",
  role: "Member",
  selected: "inbox",
  places: [{ id: "inbox", icon: "mail", label: "Inbox", goto: "inbox", count: 0 }],
  footer: { id: "settings", icon: "settings", label: "Settings", goto: "settings" },
} as const;
function render(open: boolean, back = false, present: "page" | "sheet" = "page") {
  return renderToStaticMarkup(
    <TamaguiProvider config={config} defaultTheme="kit_calm_light_moss">
      <KitProvider theme={{ preset: "calm", mode: "light", accent: "moss" }} interactive>
        <ScreenShell
          screen="home"
          title="Home"
          back={back}
          present={present}
          drawer={{ ...drawer, open }}
          tabs={[{ icon: "mail", label: "Inbox", goto: "inbox" }]}
        >
          Content
        </ScreenShell>
      </KitProvider>
    </TamaguiProvider>,
  );
}
it("renders stable host-only drawer places, selection and a zero count", () => {
  const html = render(true);
  for (const part of ["drawer", "drawer/inbox", "drawer/settings", "drawer_close", "drawer_scrim"])
    expect(html).toContain(`home/shell/${part}`);
  expect(html).toContain('aria-current="page"');
  expect(html).toContain('aria-label="Inbox, 0"');
  expect(html).toContain('role="dialog"');
  expect(html).toContain("inert");
  expect(html).not.toContain('role="tablist"');
});
it("omits closed drawer parts, preserves Back and sheet Close, and never mixes tabs with menu", () => {
  expect(render(false)).toContain("home/shell/menu");
  expect(render(false)).not.toContain("home/shell/drawer");
  for (const html of [render(true, true), render(true, false, "sheet")]) {
    expect(html).not.toContain("home/shell/menu");
    expect(html).not.toContain('role="dialog"');
    expect(html).not.toContain('role="tablist"');
  }
  expect(render(true, true)).toContain("home/shell/back");
  expect(render(true, false, "sheet")).toContain("home/shell/close");
});
