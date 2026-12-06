// `?trial=1&w=390`: one built trial part (trial parts plan, T3 fast lane), every example in a phone-width frame,
// in calm light and calm dark. The slow lane (T4) adds the theme axes: `&preset=<id>` (repeated, one column
// each), `&mode=light|dark` (repeated) and `&density=comfortable|compact`. The built part is handed in as `globalThis.__trialPart` by `pnpm trial:check`;
// its module runs the way the phone runs it: CommonJS that may require only the JSX runtime and the kit's
// drawing pieces. Each frame says when it drew (`data-trial-drawn`) or threw (`data-trial-error`).
import { Component, type ReactNode } from "react";
import * as jsxRuntime from "react/jsx-runtime";
import { TamaguiProvider, Text, XStack, YStack } from "tamagui";
import { accents, presets, space, type ThemeChoice } from "@lmthing/ui/catalog";
import * as kit from "@lmthing/ui/kit";
import { config, previewComponent } from "../index";
import { galleryParts } from "./parts";

type Built = { meta: { id: string }; examples: Record<string, unknown>[]; module: string };
type View = (props: object) => ReactNode;

const scope: Record<string, object> = {
  "react/jsx-runtime": jsxRuntime,
  "@lmthing/ui/kit": Object.freeze(
    Object.fromEntries(Object.entries(kit).filter(([name]) => /^(Kit[A-Z]\w*|useKit)$/u.test(name))),
  ),
};

/** The phone's loader (`apps/lmthing` `shell/trialModule.ts`): the same scope, the same shadowed globals. */
function runModule(source: string): Record<string, unknown> {
  const module = { exports: {} as Record<string, unknown> };
  const require = (name: string) => {
    if (!Object.hasOwn(scope, name)) throw new Error(`Trial part asked for ${name}, outside its scope.`);
    return scope[name];
  };
  const shadowed = [
    "window",
    "self",
    "globalThis",
    "document",
    "navigator",
    "location",
    "fetch",
    "localStorage",
  ];
  const run = new Function("require", "module", "exports", ...shadowed, `"use strict";\n${source}`);
  run(require, module, module.exports, ...shadowed.map(() => undefined));
  return module.exports;
}

class Boundary extends Component<{ frame: string; children: ReactNode }, { error?: string }> {
  override state: { error?: string } = {};
  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
  override render() {
    if (this.state.error !== undefined)
      return (
        <Text data-trial-error={this.props.frame} fontSize={12}>
          {this.state.error}
        </Text>
      );
    return <YStack data-trial-drawn={this.props.frame}>{this.props.children}</YStack>;
  }
}

type Axes = Pick<ThemeChoice, "preset" | "mode" | "density">;

function Frame({
  View,
  example,
  axes,
  frame,
  width,
}: {
  View: View;
  example: object;
  axes: Axes;
  frame: string;
  width: number;
}) {
  const theme: ThemeChoice = { ...axes, accent: accents[0]!.id };
  return (
    <YStack gap={space.xs}>
      <Text fontSize={12}>{frame}</Text>
      <kit.KitProvider theme={theme} parts={galleryParts}>
        <YStack
          width={width}
          backgroundColor="$bg"
          paddingHorizontal={space.md}
          paddingVertical={space.lg}
          data-look-frame={frame}
        >
          <kit.PartScope screen={frame} component={previewComponent} rev={1} state="filled">
            <Boundary frame={frame}>
              <View {...example} />
            </Boundary>
          </kit.PartScope>
        </YStack>
      </kit.KitProvider>
    </YStack>
  );
}

/** The columns to draw: each mode, then each preset (calm alone when none is named). */
function columnsOf(presetIds: string[], modeIds: string[], density: string | null): Axes[] {
  const shown = presets.filter(({ id }) => presetIds.includes(id)).map(({ id }) => id);
  const modes = (["light", "dark"] as const).filter((mode) => !modeIds.length || modeIds.includes(mode));
  const chosen = density === "compact" ? "compact" : "comfortable";
  return modes.flatMap((mode) =>
    (shown.length ? shown : (["calm"] as const)).map((preset) => ({ preset, mode, density: chosen })),
  );
}

export function TrialLook({
  width,
  presets: presetIds = [],
  modes = [],
  density = null,
}: {
  width: number;
  presets?: string[];
  modes?: string[];
  density?: string | null;
}) {
  const named = presetIds.length > 0 || density !== null;
  const built = (globalThis as { __trialPart?: Built }).__trialPart;
  let View: View | undefined;
  let failure: string | undefined;
  try {
    if (!built) throw new Error("No trial part was handed in.");
    const view = runModule(built.module)[built.meta.id];
    if (typeof view !== "function") throw new Error(`The module has no view named ${built.meta.id}.`);
    View = view as View;
  } catch (error) {
    failure = error instanceof Error ? error.message : String(error);
  }
  return (
    <TamaguiProvider config={config} defaultTheme="kit_calm_light_moss">
      <XStack
        padding={space.lg}
        gap={space.xl}
        alignItems="flex-start"
        backgroundColor="$bg"
        data-trial-ready="1"
      >
        {failure || !View || !built ? (
          <Text data-trial-error="module">{failure ?? "No view."}</Text>
        ) : (
          columnsOf(presetIds, modes, density).map((axes) => {
            const column = named ? `${axes.preset}_${axes.mode}_${axes.density}` : axes.mode;
            return (
              <YStack key={column} gap={space.lg}>
                {built.examples.map((example, index) => (
                  <Frame
                    key={index}
                    View={View!}
                    example={example}
                    axes={axes}
                    frame={`${column}_${index + 1}`}
                    width={width}
                  />
                ))}
              </YStack>
            );
          })
        )}
      </XStack>
    </TamaguiProvider>
  );
}
