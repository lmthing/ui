import React from "react";
import { createRoot } from "react-dom/client";
import { TamaguiProvider } from "tamagui";
import { components, themeName } from "@lmthing/ui/catalog";
import { createScreenController, KitProvider, PartScope } from "@lmthing/ui/kit";
import { Field } from "../../../src/components/Field";
import { config } from "../../render";

const theme = { preset: "calm", mode: "light", accent: "moss" } as const;
const environment = {
  insets: { top: 0, right: 0, bottom: 0, left: 0 },
  keyboardHeight: 0,
  reduceMotion: true,
  agentMode: false,
};
const fields = [
  { id: "date", label: "Walk date", kind: "date", value: "2026-12-05" },
  { id: "time", label: "Walk time", kind: "time", value: "09:00" },
  { id: "instant", label: "Checked in at", kind: "date", value: "2026-11-30T09:00:00Z" },
  { id: "blank", label: "Start time", kind: "time" },
] as const;

const controllers: Record<string, ReturnType<typeof createScreenController>> = {};
(globalThis as { readField?: (lang: string, id: string) => unknown }).readField = (lang, id) =>
  controllers[lang]!.store.get(`pickers/${id}/field`);

function Screen({ lang }: { lang: string }) {
  const screen = { id: "pickers", components: fields.map((field) => ({ ...field, c: "Field" })) };
  const controller = (controllers[lang] ??= createScreenController({ screen, defs: components, lang }));
  return (
    <KitProvider theme={theme} lang={lang} controller={controller} environment={environment} interactive>
      <section data-testid={lang}>
        {fields.map(({ id, ...field }) => (
          <PartScope key={id} screen="pickers" component={id} state="filled" rev={1}>
            <Field {...components.Field.props.parse(field)} />
          </PartScope>
        ))}
      </section>
    </KitProvider>
  );
}

createRoot(document.getElementById("root")!).render(
  <TamaguiProvider config={config} defaultTheme={themeName(theme)}>
    <div style={{ display: "grid", gridTemplateColumns: "320px 390px", gap: 24 }}>
      <Screen lang="en-US" />
      <Screen lang="fr-FR" />
    </div>
  </TamaguiProvider>,
);
