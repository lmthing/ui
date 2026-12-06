// `?model=<pack>&w=390`: every placement in a pack's data model (lmthing decisions 36 and 37), drawn from the
// model's own sample records for today, in calm light and calm dark, with the app currency set to EUR so a price
// that ignores it shows. Each frame is named `<component>_<role>_<mode>`. Data only: no model call.
// `&mode=light` draws one mode; `&uses=3-5` draws only those placements (0-based, inclusive).
import { useMemo } from "react";
import { TamaguiProvider, Text, XStack, YStack } from "tamagui";
import {
  accents,
  bindProps,
  components,
  packModels,
  sampleRecords,
  space,
  stampItemIds,
  type Definition,
  type PackModel,
  type ThemeChoice,
} from "@lmthing/ui/catalog";
import * as kit from "@lmthing/ui/kit";
import { config, previewComponent } from "../index";
import { galleryParts } from "./parts";
import { resolvePhoto } from "./photos";

type View = (props: object) => React.ReactNode;

function Frame({
  def,
  input,
  mode,
  frame,
  width,
  now,
}: {
  def: Definition;
  input: Record<string, unknown>;
  mode: "light" | "dark";
  frame: string;
  width: number;
  now: number;
}) {
  const theme: ThemeChoice = { preset: "calm", mode, density: "comfortable", accent: accents[0]!.id };
  const View = kit.renderers[def.meta.id as keyof typeof kit.renderers] as View;
  const parsed = def.props.safeParse(input);
  const controller = useMemo(
    () =>
      kit.createScreenController({
        screen: {
          id: frame.toLowerCase(),
          components: [{ ...input, id: previewComponent, c: def.meta.id, state: "filled" }],
        },
        defs: { [def.meta.id]: def },
        ...(def.meta.id === "RequestQueue" ? { deviceData: { requestQueue: [{ now }] } } : {}),
        currency: "EUR",
        interactive: false,
      }),
    [def, frame, input, now],
  );
  return (
    <YStack gap={space.xs}>
      <Text fontSize={12}>{frame}</Text>
      <kit.KitProvider
        theme={theme}
        parts={galleryParts}
        controller={controller}
        resolvePhoto={(ref) => resolvePhoto(ref, theme)}
      >
        <YStack
          width={width}
          backgroundColor="$bg"
          paddingHorizontal={space.md}
          paddingVertical={space.lg}
          data-look-frame={frame}
        >
          {parsed.success ? (
            <kit.PartScope screen={frame.toLowerCase()} component={previewComponent} rev={1} state="filled">
              <View {...stampItemIds(def.meta, parsed.data as Record<string, unknown>)} />
            </kit.PartScope>
          ) : (
            <Text data-model-error={frame}>
              {parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("\n")}
            </Text>
          )}
        </YStack>
      </kit.KitProvider>
    </YStack>
  );
}

export function ModelLook({
  pack,
  width,
  modes,
  uses,
}: {
  pack: string;
  width: number;
  modes: string[];
  uses: string | null;
}) {
  const model = (packModels as Record<string, PackModel>)[pack];
  if (!model) return <Text data-model-error="pack">No model for {pack}.</Text>;
  const now = Date.now();
  const fixture = sampleRecords(model, new Date(now).toISOString().slice(0, 10));
  const [from, to] = (uses ?? `0-${model.uses.length - 1}`).split("-").map(Number);
  return (
    <TamaguiProvider config={config} defaultTheme="kit_calm_light_moss">
      <XStack
        padding={space.lg}
        gap={space.xl}
        alignItems="flex-start"
        backgroundColor="$bg"
        data-model-ready="1"
      >
        {(["light", "dark"] as const)
          .filter((mode) => !modes.length || modes.includes(mode))
          .map((mode) => (
            <YStack key={mode} gap={space.lg}>
              {model.uses.slice(from, (to ?? from!) + 1).map((use) => {
                const frame = `${use.component}_${use.roles.join("-")}_${mode}`;
                const def = (components as unknown as Record<string, Definition>)[use.component]!;
                return (
                  <Frame
                    key={frame}
                    def={def}
                    input={bindProps(model, fixture, use)}
                    mode={mode}
                    frame={frame}
                    width={width}
                    now={now}
                  />
                );
              })}
            </YStack>
          ))}
      </XStack>
    </TamaguiProvider>
  );
}
