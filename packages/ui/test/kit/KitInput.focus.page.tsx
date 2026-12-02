import { createRoot } from "react-dom/client";
import { TamaguiProvider } from "tamagui";
import { config } from "../../../../apps/gallery/tamagui.config";
import { presets, themeName, type ThemeChoice } from "../../src/catalog";
import * as field from "../../src/components/Field";
import { PhoneScreen, publishBrowserAgent } from "../../src/kit/screen";

const query = new URLSearchParams(location.search);
const theme: ThemeChoice = {
  preset: presets.find(({ id }) => id === query.get("preset"))?.id ?? "calm",
  mode: query.get("mode") === "dark" ? "dark" : "light",
  accent: "moss",
};
const screen = {
  id: "home",
  components: [
    { id: "c1", c: "Field", kind: "text", label: "Plant name", value: "Fern" },
    { id: "c2", c: "Field", kind: "text", label: "Location", value: "Window" },
  ],
};

createRoot(document.getElementById("root")!).render(
  <TamaguiProvider config={config} defaultTheme={themeName(theme)}>
    <PhoneScreen
      defs={{ Field: field }}
      renderers={{ Field: field.Field }}
      screen={screen}
      theme={theme}
      interactive={!query.has("readonly")}
      onReady={publishBrowserAgent}
    />
  </TamaguiProvider>,
);
