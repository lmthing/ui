// `?trial=1&w=390`: one built trial part (trial parts plan, T3 fast lane), every example in a phone-width frame,
// in calm light and calm dark. The built part is handed in as `globalThis.__trialPart` by `pnpm trial:check`;
// its module runs the way the phone runs it: CommonJS that may require only the JSX runtime and the kit's
// drawing pieces. Each frame says when it drew (`data-trial-drawn`) or threw (`data-trial-error`).
import { Component, type ReactNode } from "react";
import * as jsxRuntime from "react/jsx-runtime";
import { TamaguiProvider, Text, XStack, YStack } from "tamagui";
import { accents, space } from "@lmthing/ui/catalog";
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

function Frame({
  View,
  example,
  mode,
  frame,
  width,
}: {
  View: View;
  example: object;
  mode: "light" | "dark";
  frame: string;
  width: number;
}) {
  const theme = { preset: "calm", mode, accent: accents[0]!.id } as never;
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

export function TrialLook({ width }: { width: number }) {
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
          (["light", "dark"] as const).map((mode) => (
            <YStack key={mode} gap={space.lg}>
              {built.examples.map((example, index) => (
                <Frame
                  key={index}
                  View={View!}
                  example={example}
                  mode={mode}
                  frame={`${mode}_${index + 1}`}
                  width={width}
                />
              ))}
            </YStack>
          ))
        )}
      </XStack>
    </TamaguiProvider>
  );
}
