import { TamaguiProvider, Text, YStack } from "tamagui";
import { flowBlueprints, flowSlots, space, themeName } from "@lmthing/ui/catalog";
import { config } from "../../index";
import { fillCopy, flowFixtures, framesFor, previewScreen } from "../../fixtures/flow-blueprints";
import { FlowPhone, flowTheme } from "./FlowPhone";
import { flowWords } from "./flow-copy";

export function FlowLook({ width }: { width: number }) {
  return (
    <TamaguiProvider config={config} defaultTheme={themeName(flowTheme)}>
      <YStack gap={space.lg} alignItems="center" paddingVertical={space.lg} backgroundColor="$bg">
        {flowBlueprints.list.map((blueprint) => {
          const fixture = flowFixtures[blueprint.id];
          const steps = fixture.steps(fixture.data, "");
          return (
            <YStack key={blueprint.id} width={width} gap={space.md}>
              <Text tag="h1" color="$text" fontSize="$heading">
                {blueprint.title}
              </Text>
              {[
                ...framesFor(blueprint).map((frame) => ({ ...frame, example: undefined })),
                ...Object.entries(fixture.examples ?? {}).map(([id, example]) => ({
                  id,
                  screen: blueprint.steps[example.step]!,
                  state: undefined,
                  example,
                })),
              ].flatMap(({ id, screen, state, example }) => {
                const data = example?.data ?? fixture.data;
                const sample = example
                  ? fixture.steps(data, "")[example.step]!
                  : state
                    ? fixture.states(data)[state]
                    : steps[id]!;
                const variants = flowSlots.flatMap((slot) =>
                  (screen.slots[slot] ?? []).slice(1).map(({ component }, index) => ({
                    label: component,
                    choices: { [slot]: index + 1 },
                  })),
                );
                return (
                  example
                    ? [{ label: example.label, choices: example.choices }]
                    : [{ label: "", choices: {} }, ...variants]
                ).map(({ label, choices }) => {
                  const key = `${blueprint.id}_${id}${label && !example ? `_${label.toLowerCase()}` : ""}`;
                  const title = fillCopy(screen.copy.title, data);
                  return (
                    <YStack key={key} gap={space.xs}>
                      <Text color="$muted" fontSize="$label" data-look-label>
                        {[state && flowWords.states[state], title, label].filter(Boolean).join(" · ")}
                      </Text>
                      <YStack width={width} data-look-frame={key}>
                        <FlowPhone
                          blueprint={screen}
                          screen={previewScreen(key, screen, sample, data, choices, Boolean(example?.from))}
                        />
                      </YStack>
                    </YStack>
                  );
                });
              })}
            </YStack>
          );
        })}
      </YStack>
    </TamaguiProvider>
  );
}
