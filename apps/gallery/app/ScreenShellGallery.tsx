import { useRef, useState } from "react";
import { TamaguiProvider, Text, XStack, YStack } from "tamagui";
import { component, space, themeName, type ThemeChoice } from "@lmthing/ui/catalog";
import { KitProvider, KitText, PartScope, ScreenShell, type ScreenShellProps } from "@lmthing/ui/kit";
import { config } from "../index";
import { galleryParts } from "./parts";
import { screenPresets } from "./overview";

const cases = [
  {
    id: "page",
    title: "Watering schedule",
    present: "page",
    back: true,
    actions: [
      { address: "action/0", icon: "calendar", label: "Change date" },
      { address: "action/1", icon: "plus", label: "Add reminder" },
    ],
    lead: "Next watering",
    detail: "Fern and basil · Tomorrow morning",
  },
  {
    id: "place",
    title: "My plants",
    present: "page",
    back: false,
    tabs: [
      { icon: "sun", label: "Today", goto: "today" },
      { icon: "leaf", label: "Plants", goto: "plants" },
      { icon: "calendar", label: "Schedule", goto: "schedule", count: 2 },
    ],
    lead: "Recently watered",
    detail: "Fern · Bathroom\nBasil · Kitchen",
  },
  {
    id: "sheet",
    title: "Reminder details",
    present: "sheet",
    back: true,
    lead: "Water the fern",
    detail: "Tomorrow at 9 am · Repeats weekly",
  },
] as const satisfies readonly (Omit<ScreenShellProps, "screen" | "children"> & {
  id: string;
  lead: string;
  detail: string;
})[];

function ShellExample({
  example: { id, lead, detail, ...shell },
  theme,
  width,
}: {
  example: (typeof cases)[number];
  theme: ThemeChoice;
  width: number;
}) {
  const [at, setAt] = useState(1);
  const [tap, setTap] = useState<{ address: string; registered: boolean }>();
  const titleFocusRef = useRef<{ focus(): void }>(null);
  const screen = `shell_${theme.preset}_${theme.mode}_${id}`;
  const onTap: ScreenShellProps["onTap"] = (address, goto) => {
    const part = galleryParts.snapshot().find((entry) => entry.address === address);
    setTap({ address, registered: Boolean(part?.rect.width && part.rect.height) });
    if (goto && "tabs" in shell) setAt(shell.tabs.findIndex((tab) => tab.goto === goto));
    if (address.endsWith("/back")) titleFocusRef.current?.focus();
  };
  return (
    <YStack gap={space.xs}>
      <Text data-look-label>{`${theme.preset} · ${id}`}</Text>
      <KitProvider theme={theme} interactive parts={galleryParts}>
        <YStack
          width={width}
          height={component.Gallery.flowHeight}
          backgroundColor="$raised"
          data-look-frame={screen}
          data-shell-tap={tap?.address}
          data-shell-registered={tap?.registered}
        >
          {shell.present === "sheet" && <YStack flex={1} />}
          <ScreenShell screen={screen} {...shell} at={at} onTap={onTap} titleFocusRef={titleFocusRef}>
            <PartScope screen={screen} component="example" rev={1} state="filled">
              <YStack padding={space.gutter} gap={space.sm}>
                <KitText part={null} role="label">
                  {lead}
                </KitText>
                <KitText part={null} tone="muted">
                  {detail}
                </KitText>
              </YStack>
            </PartScope>
          </ScreenShell>
        </YStack>
      </KitProvider>
    </YStack>
  );
}

export function ScreenShellGallery({
  width,
  mode,
  presetIds,
}: {
  width: number;
  mode?: ThemeChoice["mode"];
  presetIds: readonly string[];
}) {
  const themes = screenPresets(presetIds.length ? presetIds : ["calm", "paper"]).flatMap(({ id }) =>
    (mode ? [mode] : (["light", "dark"] as const)).map((mode) => ({
      preset: id,
      mode,
      accent: "moss" as const,
    })),
  );
  return (
    <TamaguiProvider
      config={config}
      defaultTheme={themeName(themes[0] ?? { preset: "calm", mode: "light", accent: "moss" })}
    >
      <XStack padding={space.lg} gap={space.xl} flexWrap="wrap" backgroundColor="$bg" minHeight="100vh">
        {themes.map((theme) => (
          <YStack key={themeName(theme)} gap={space.lg}>
            {cases.map((example) => (
              <ShellExample key={example.id} {...{ example, theme, width }} />
            ))}
          </YStack>
        ))}
      </XStack>
    </TamaguiProvider>
  );
}
