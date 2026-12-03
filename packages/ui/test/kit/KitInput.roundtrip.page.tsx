import { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { TamaguiProvider } from "tamagui";
import { config } from "../../../../apps/gallery/tamagui.config";
import { themeName, type ThemeChoice } from "../../src/catalog";
import * as field from "../../src/components/Field";
import { createInteractionStore } from "../../src/kit/interact";
import { PhoneScreen, publishBrowserAgent } from "../../src/kit/screen";

declare global {
  interface Window {
    __typed: string[];
  }
}

const theme: ThemeChoice = { preset: "calm", mode: "light", accent: "moss" };
window.__typed = [];

// Like a run-engine host: every accepted keystroke becomes the projected value,
// and the screen is drawn again from it with a fresh interaction store.
function Host() {
  const [value, setValue] = useState("");
  const screen = useMemo(
    () => ({
      id: "home",
      components: [{ id: "c1", c: "Field", kind: "text", label: "Notes", ...(value ? { value } : {}) }],
    }),
    [value],
  );
  const interaction = useMemo(() => createInteractionStore(), [screen]);
  return (
    <PhoneScreen
      defs={{ Field: field }}
      renderers={{ Field: field.Field }}
      screen={screen}
      theme={theme}
      interaction={interaction}
      interactive
      onAction={(step) => {
        if (step.action !== "type" || typeof step.value !== "string") return;
        window.__typed.push(step.value);
        setValue(step.value);
      }}
      onReady={publishBrowserAgent}
    />
  );
}

createRoot(document.getElementById("root")!).render(
  <TamaguiProvider config={config} defaultTheme={themeName(theme)}>
    <Host />
  </TamaguiProvider>,
);
