import { TamaguiProvider, Text, YStack } from "tamagui";
import { component, flowBlueprints, radius, space, themeName } from "@lmthing/ui/catalog";
import { config } from "../../index";
import { flowTheme } from "./FlowPhone";
import { FlowPlayer } from "./FlowPlayer";
import { flowWords } from "./flow-copy";

export function FlowGallery({ id }: { id: string }) {
  const blueprint = flowBlueprints.get(id);
  return (
    <TamaguiProvider config={config} defaultTheme={themeName(flowTheme)}>
      <YStack minHeight="100vh" backgroundColor="$bg" paddingVertical={space.lg}>
        <YStack width="100%" maxWidth={component.Gallery.flowWidth} alignSelf="center" gap={space.md}>
          <YStack paddingHorizontal={space.md} gap={space.sm}>
            <Text tag="a" href={id ? "?flows" : "./"} color="$accent" fontSize="$label">
              {id ? flowWords.all : flowWords.gallery}
            </Text>
            <Text tag="h1" color="$text" fontSize="$heading" fontWeight="700" margin={0}>
              {blueprint?.title ?? flowWords.title}
            </Text>
            <Text color="$muted" fontSize="$body">
              {blueprint?.purpose ?? (id ? flowWords.missing : flowWords.intro)}
            </Text>
          </YStack>
          {blueprint ? (
            <FlowPlayer blueprint={blueprint} />
          ) : (
            !id && (
              <YStack paddingHorizontal={space.md} gap={space.sm}>
                {flowBlueprints.list.map(({ id, title, purpose }) => (
                  <Text key={id} tag="a" href={`?flows=${id}`} display="block" textDecorationLine="none">
                    <YStack
                      backgroundColor="$surface"
                      borderColor="$line"
                      borderWidth={component.base.borderWidth}
                      borderRadius={radius.md}
                      padding={space.md}
                      gap={space.xs}
                    >
                      <Text color="$text" fontSize="$body" fontWeight="700">
                        {title}
                      </Text>
                      <Text color="$muted" fontSize="$label">
                        {purpose}
                      </Text>
                    </YStack>
                  </Text>
                ))}
              </YStack>
            )
          )}
        </YStack>
      </YStack>
    </TamaguiProvider>
  );
}
