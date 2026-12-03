import { useState } from "react";
import { TamaguiProvider, Text, YStack } from "tamagui";
import { component, space, themeName, type ThemeChoice } from "@lmthing/ui/catalog";
import {
  defaultEnvironment,
  KitProvider,
  KitText,
  PartScope,
  ScreenShell,
  type DrawerPlace,
} from "@lmthing/ui/kit";
import { config } from "../index";
import { galleryParts } from "./parts";

const places: readonly DrawerPlace[] = [
  { id: "today", icon: "sun", label: "Today", goto: "today", group: "Care" },
  { id: "plants", icon: "leaf", label: "My plants", goto: "plants", group: "Care" },
  { id: "schedule", icon: "calendar", label: "Schedule", goto: "schedule", count: 2, group: "Care" },
  { id: "journal", icon: "bookmark", label: "Plant journal", goto: "journal", group: "Discover" },
  { id: "guides", icon: "search", label: "Growing guides", goto: "guides", group: "Discover" },
  { id: "community", icon: "users", label: "Community", goto: "community", count: 12, group: "Connect" },
  { id: "messages", icon: "message", label: "Messages", goto: "messages", count: 0, group: "Connect" },
  { id: "saved", icon: "heart", label: "Saved ideas", goto: "saved", group: "Connect" },
];
const cases = ["closed", "open", "grouped", "reduced", "long_labels"] as const;
type Case = (typeof cases)[number];

function DrawerExample({ id, width, theme }: { id: Case; width: number; theme: ThemeChoice }) {
  const [open, setOpen] = useState(id !== "closed");
  const [selected, setSelected] = useState("plants");
  const [tap, setTap] = useState<{ address: string; registered: boolean }>();
  const screen = `drawer_${theme.mode}_${id}`;
  const rows = places.map(({ group, ...place }) => ({
    ...place,
    ...(id === "grouped" ? { group } : {}),
    ...(id === "long_labels" ? { label: `${place.label} and seasonal growing recommendations` } : {}),
  }));
  return (
    <YStack gap={space.xs}>
      <Text data-look-label>{`${theme.mode} · ${id}`}</Text>
      <KitProvider
        theme={theme}
        interactive
        parts={galleryParts}
        environment={{ ...defaultEnvironment, reduceMotion: id === "reduced" }}
      >
        <YStack
          width={width}
          height={component.Drawer.previewHeight}
          data-look-frame={screen}
          data-kit-screen={screen}
          data-shell-tap={tap?.address}
          data-shell-registered={tap?.registered}
        >
          <ScreenShell
            screen={screen}
            title={places.find((place) => place.id === selected)?.label ?? "Settings"}
            back={false}
            present="page"
            drawer={{
              open,
              onOpen: () => setOpen(true),
              onClose: () => setOpen(false),
              appName: id === "long_labels" ? "Ledge indoor garden and growing journal" : "Ledge",
              role: "Plant keeper",
              places: rows,
              selected,
              footer: { id: "settings", icon: "settings", label: "Settings", goto: "settings" },
            }}
            onTap={(address, goto) => {
              const part = galleryParts.snapshot().find((part) => part.address === address);
              setTap({ address, registered: Boolean(part?.rect.width && part.rect.height) });
              if (goto) setSelected(goto);
            }}
          >
            <PartScope screen={screen} component="example" rev={1} state="filled">
              <YStack padding={space.gutter} gap={space.sm}>
                <KitText part={null} role="heading">
                  Recently watered
                </KitText>
                <KitText part={null} tone="muted">
                  Fern · Bathroom
                </KitText>
                <KitText part={null} tone="muted">
                  Basil · Kitchen
                </KitText>
              </YStack>
            </PartScope>
          </ScreenShell>
        </YStack>
      </KitProvider>
    </YStack>
  );
}

export function DrawerGallery({
  width,
  mode,
  only,
}: {
  width: number;
  mode: ThemeChoice["mode"];
  only?: string | null;
}) {
  const theme = { preset: "calm", accent: "moss", mode } as const;
  return (
    <TamaguiProvider config={config} defaultTheme={themeName(theme)}>
      <YStack
        padding={space.lg}
        gap={space.xl}
        backgroundColor="$bg"
        minHeight="100vh"
        alignItems="flex-start"
      >
        {cases
          .filter((id) => !only || only === id)
          .map((id) => (
            <DrawerExample key={id} {...{ id, width, theme }} />
          ))}
      </YStack>
    </TamaguiProvider>
  );
}
