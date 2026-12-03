import React from "react";
import { createRoot } from "react-dom/client";
import { TamaguiProvider } from "tamagui";
import { components, createRegistry, repairComponent, stampItemIds, themeName } from "@lmthing/ui/catalog";
import { createScreenController, KitProvider, PartScope, PhoneScreen } from "@lmthing/ui/kit";
import { Field } from "../../../src/components/Field";
import { Button } from "../../../src/components/Button";
import { Sheet } from "../../../src/components/Sheet";
import { List } from "../../../src/components/List";
import { config } from "../../render";

const theme = { preset: "calm", mode: "light", accent: "moss" } as const;
const registry = createRegistry();
const context = { cast: { things: [], items: [] } };
const label = "Confirm arrival and update queue";
const status = "Arrival confirmed · queue updated";
const single = "Uncharacteristically";

function repaired(c: "Button" | "List" | "Sheet", props: Record<string, unknown>) {
  const {
    c: _c,
    id: _id,
    state: _state,
    ...fixed
  } = repairComponent({ c, ...props }, registry, context).component!;
  return fixed;
}

const button = components.Button.props.parse(repaired("Button", { label, icon: "check", goto: "arrival" }));
const sheet = stampItemIds(
  components.Sheet.meta,
  components.Sheet.props.parse(
    repaired("Sheet", {
      title: "Arrival",
      items: [{ label: "Next", value: "Check the queue" }],
      action: { label },
    }),
  ),
) as Parameters<typeof Sheet>[0];
const list = stampItemIds(
  components.List.meta,
  components.List.props.parse(
    repaired("List", {
      rows: [
        { title: "Morning appointment", badge: status, tone: "good", goto: "arrival" },
        { title: "Afternoon appointment", badge: "Awaiting arrival", tone: "warn", goto: "arrival" },
      ],
    }),
  ),
) as Parameters<typeof List>[0];

const fields = [
  { label: "Walk date", kind: "date", value: "2026-12-05" },
  { label: "Walk time", kind: "time", value: "09:00" },
  { label: "Checked in at", kind: "date", value: "2026-11-30T09:00:00Z" },
  { label: "When", kind: "text", value: "2026-11-30T09:00:00-05:00" },
] as const;

const dateScreens = ["en-US", "fr-FR"].map((lang) => ({
  lang,
  screen: {
    id: "dates",
    components: fields.map((field, index) => ({
      ...field,
      c: "Field",
      id: `${lang.slice(0, 2)}_${index}`,
    })),
  },
}));

function Dates() {
  return dateScreens.map(({ lang, screen }) => {
    const controller = createScreenController({ screen, defs: components, lang });
    return (
      <KitProvider key={lang} theme={theme} lang={lang} controller={controller} interactive>
        <div className="locale">
          {screen.components.map(({ id, c: _c, ...field }) => (
            <PartScope key={id} screen={screen.id} component={id} state="filled" rev={1}>
              <Field {...components.Field.props.parse(field)} />
            </PartScope>
          ))}
          <output data-testid={`${lang}-stored`} hidden>
            <button
              onClick={(event) => {
                event.currentTarget.parentElement!.dataset.read = controller.read();
              }}
            >
              Read
            </button>
          </output>
        </div>
      </KitProvider>
    );
  });
}

function Fixture() {
  return (
    <TamaguiProvider config={config} defaultTheme={themeName(theme)}>
      <section data-testid="dates">
        <Dates />
      </section>
      <KitProvider
        theme={theme}
        interactive
        onLink={() => {
          document.body.dataset.followed = "true";
        }}
      >
        <section data-testid="buttons">
          <div style={{ width: "55%" }}>
            <PartScope screen="actions" component="button" state="filled" rev={1}>
              <Button {...button} />
            </PartScope>
          </div>
          <div style={{ width: "34%" }}>
            <PartScope screen="actions" component="single" state="filled" rev={1}>
              <Button {...components.Button.props.parse({ label: single })} />
            </PartScope>
          </div>
          <div style={{ width: "60%" }}>
            <PartScope screen="actions" component="sheet" state="filled" rev={1}>
              <Sheet {...sheet} />
            </PartScope>
          </div>
        </section>
        <section data-testid="status">
          <PartScope screen="status" component="wide" state="filled" rev={1}>
            <List {...list} />
          </PartScope>
          <div style={{ width: "60%" }}>
            <PartScope screen="status" component="narrow" state="filled" rev={1}>
              <List {...list} />
            </PartScope>
          </div>
        </section>
      </KitProvider>
      <section data-testid="labels">
        <PhoneScreen
          theme={theme}
          interactive
          screen={{
            id: "labels",
            components: [
              { c: "Field", id: "short", label: "Capacity", kind: "number", value: "25" },
              {
                c: "Field",
                id: "capacity",
                label: "Maximum number of preorders accepted for each pickup slot",
                kind: "number",
                value: "25",
              },
              {
                c: "Card",
                id: "ready",
                title: "Morgan Lee",
                badge: "Ready for pickup",
                tone: "good",
              },
              {
                c: "Choice",
                id: "choice",
                ...components.Choice.examples.at(-1)!,
              },
              { c: "List", id: "records", ...components.List.examples.at(-1)! },
            ],
          }}
        />
      </section>
      <section data-testid="label-limits">
        <PhoneScreen
          theme={theme}
          screen={{
            id: "limits",
            components: [
              { c: "Field", id: "field", label: "W".repeat(60) },
              { c: "Card", id: "card", title: "Status", badge: "W".repeat(40) },
            ],
          }}
        />
      </section>
    </TamaguiProvider>
  );
}

createRoot(document.getElementById("root")!).render(<Fixture />);
