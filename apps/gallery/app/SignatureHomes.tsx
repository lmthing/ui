import { useState } from "react";
import { TamaguiProvider, Text, XStack, YStack } from "tamagui";
import { component, space, themeName, type ScreenLike, type ThemeChoice } from "@lmthing/ui/catalog";
import { PhoneScreen } from "@lmthing/ui/kit";
import { signatureHomePairs } from "../fixtures/signature-homes";
import { config, resolvePhoto } from "../index";

const theme = { preset: "calm", mode: "light", accent: "moss" } satisfies ThemeChoice;
const plantImages = new Set(["lib:fern", "lib:monstera", "lib:aloe"]);
const fixturePhoto = (ref: string) =>
  plantImages.has(ref)
    ? `/art-styles/natural_photo-${ref.slice(4)}.jpg`
    : resolvePhoto(ref, theme, undefined, true);

function HomePhone({ name, home, records }: { name: string; home: ScreenLike; records: ScreenLike[] }) {
  const [screen, setScreen] = useState(home);
  return (
    <YStack gap={space.xs}>
      <Text color="$muted" fontSize="$label" data-look-label>
        {name}
      </Text>
      <YStack
        width={component.Gallery.flowWidth}
        data-look-frame={`${home.id}_${name.toLowerCase()}`}
        data-current-screen={screen.id}
      >
        <PhoneScreen
          screen={screen}
          theme={theme}
          resolvePhoto={fixturePhoto}
          onLink={(id) =>
            setScreen(id === "back" ? home : (records.find((record) => record.id === id) ?? home))
          }
        />
      </YStack>
    </YStack>
  );
}

export function SignatureHomes() {
  return (
    <TamaguiProvider config={config} defaultTheme={themeName(theme)}>
      <YStack gap={space.xl} paddingVertical={space.lg} alignItems="center" backgroundColor="$bg">
        {Object.entries(signatureHomePairs).map(([priority, { label, ordinary, signature, records }]) => (
          <YStack key={priority} gap={space.sm} maxWidth="100%" data-signature-home={priority}>
            <Text fontSize="$heading" color="$text">{`${label} · ${priority}`}</Text>
            <XStack flexWrap="wrap" gap={space.md}>
              <HomePhone name="Ordinary" home={ordinary} records={records} />
              <HomePhone name="Signature" home={signature} records={records} />
            </XStack>
          </YStack>
        ))}
      </YStack>
    </TamaguiProvider>
  );
}
