import { useState } from "react";
import { createRoot } from "react-dom/client";
import { TamaguiProvider } from "tamagui";
import { PhoneScreen } from "@lmthing/ui/kit";
import type { ScreenLike, ThemeChoice } from "@lmthing/ui/catalog";
import { config } from "../../../../test/render";

const theme = { preset: "calm", mode: "light", accent: "moss" } satisfies ThemeChoice;
const grow = new URLSearchParams(location.search).get("scroll") === "layout";

function Fixture() {
  const [value, setValue] = useState("");
  const screen: ScreenLike = {
    id: "form",
    components: [
      { id: "heading", c: "Header", title: "Edit details" },
      { id: "feedback", c: "Note", text: "Updated details.\n".repeat(1 + (grow ? value.length : 0)) },
      ...Array.from({ length: 7 }, (_, index) => ({
        id: `detail${index}`,
        c: "Note",
        text: "Review these details before entering your note.\nAdditional information for this form.",
      })),
      { id: "note", c: "Field", label: "Note", ...(value ? { value } : {}) },
      { id: "ending", c: "Note", text: "Your note stays here while you edit." },
    ],
  };
  return (
    <TamaguiProvider config={config} defaultTheme="kit_calm_light_moss">
      <div style={{ height: "100dvh", display: "flex", flexDirection: "column" }}>
        <PhoneScreen
          {...{ screen, theme }}
          onChange={(_screen, values) => setValue(String(values["form/note/field"] ?? ""))}
        />
        <output data-testid="value">{value}</output>
      </div>
    </TamaguiProvider>
  );
}

createRoot(document.getElementById("root")!).render(<Fixture />);
