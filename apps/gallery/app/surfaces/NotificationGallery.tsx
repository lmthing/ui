import { useState, type ReactNode } from "react";
import { TamaguiProvider, XStack, YStack } from "tamagui";
import { component, radius, size, space, themeName, type ThemeChoice } from "@lmthing/ui/catalog";
import {
  KitIcon,
  KitNotificationInbox,
  KitNotificationMessage,
  KitNotificationPush,
  KitProvider,
  KitText,
  PartScope,
  ScreenShell,
  type NotificationRow,
} from "@lmthing/ui/kit";
import { config } from "../../index";
import { app } from "./surface-examples";

const updates = [
  { id: "fern", title: "Water the fern tomorrow", body: "Living room · 9:00 AM", unread: true },
  { id: "orchid", title: "Orchid care updated", body: "A new note is ready to read.", unread: true },
  { id: "basil", title: "Basil watering logged", body: "Today at 8:15 AM", unread: false },
] as const satisfies readonly NotificationRow[];
const theme = { preset: "calm", accent: "moss", mode: "light" } satisfies ThemeChoice;

function Frame({
  id,
  width,
  children,
  compact,
}: {
  id: string;
  width: number;
  children: ReactNode;
  compact?: boolean;
}) {
  return (
    <YStack gap={space.xs}>
      <KitText role="label" part={null}>
        {id}
      </KitText>
      <PartScope screen="notifications" component={id.toLowerCase()} rev={1} state="filled">
        <YStack
          position="relative"
          width={width}
          minHeight={
            component.Gallery.flowHeight - (compact ? size.control.lg + space.xl : component.base.none)
          }
          borderRadius={radius.xl}
          overflow="hidden"
          borderWidth={component.base.borderWidth}
          borderColor="$line"
          backgroundColor="$bg"
          data-look-frame={`notification-${id}`}
        >
          {children}
        </YStack>
      </PartScope>
    </YStack>
  );
}

export function NotificationGallery({ width }: { width: number }) {
  const [read, setRead] = useState<ReadonlySet<string>>(new Set());
  const [lastOpen, setLastOpen] = useState<string>();
  const onOpen = (id: string) => {
    setRead((current) => new Set([...current, id]));
    setLastOpen(updates.find((row) => row.id === id)?.title);
  };
  const rows = updates.map((row) => ({ ...row, unread: row.unread && !read.has(row.id) }));
  const count = rows.filter((row) => row.unread).length;
  return (
    <TamaguiProvider config={config} defaultTheme={themeName(theme)}>
      <KitProvider theme={theme}>
        <PartScope screen="notifications" component="gallery" rev={1} state="filled">
          <YStack padding={space.lg} backgroundColor="$surface" gap={space.lg}>
            <KitText role="title" part={null}>
              Notification surfaces
            </KitText>
            <XStack gap={space.lg} flexWrap="wrap" alignItems="flex-start">
              <Frame id="Push" width={width}>
                <YStack
                  backgroundColor="$raised"
                  alignItems="center"
                  padding={space.lg}
                  gap={space.sm}
                  flex={component.base.bodyFlex}
                >
                  <KitIcon name="lock" tone="muted" decorative />
                  <KitText role="heading" tone="muted" part={null}>
                    8:42
                  </KitText>
                  <KitText tone="muted" part={null}>
                    Monday, June 15
                  </KitText>
                  <YStack position="relative" alignSelf="stretch" flex={component.base.bodyFlex}>
                    <KitNotificationPush {...{ app, onOpen }} delivery={updates[0]} />
                  </YStack>
                </YStack>
              </Frame>
              <Frame id="Inbox" width={width}>
                <YStack padding={space.gutter}>
                  <KitNotificationInbox
                    title="Notifications"
                    empty="No notifications yet."
                    unreadLabel="Unread"
                    {...{ rows, onOpen }}
                  />
                </YStack>
              </Frame>
              <Frame id="Badge" width={width}>
                <ScreenShell
                  screen="notifications_badge"
                  title="Today"
                  present="page"
                  back={false}
                  tabs={[
                    { label: "Today", icon: "sun", goto: "today" },
                    { label: "Notifications", icon: "bell", goto: "inbox", count },
                  ]}
                >
                  <YStack gap={space.sm} padding={space.gutter}>
                    <KitText role="heading" part={null}>
                      Plant care
                    </KitText>
                    <KitText tone="muted" part={null}>
                      Your reminders and care notes stay in Notifications.
                    </KitText>
                  </YStack>
                </ScreenShell>
              </Frame>
              {(["email", "sms"] as const).map((kind) => (
                <Frame key={kind} id={kind === "email" ? "Email" : "SMS"} width={width} compact>
                  <YStack backgroundColor="$raised" flex={component.base.bodyFlex} />
                  <KitNotificationMessage
                    {...{ app, kind }}
                    content={kind === "email" ? updates[1] : updates[0]}
                  />
                </Frame>
              ))}
            </XStack>
            <YStack role="status">
              <KitText part={null}>{lastOpen ? `Opened: ${lastOpen}` : ""}</KitText>
            </YStack>
          </YStack>
        </PartScope>
      </KitProvider>
    </TamaguiProvider>
  );
}
