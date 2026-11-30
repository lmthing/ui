import type { ReactNode } from "react";
import { XStack, YStack } from "tamagui";
import { component, radius, size, space, zIndex } from "../../catalog";
import { minimumTouchSize, webActivation } from "../a11y";
import { KitIcon, KitSheet, KitText } from "../base";
import { SheetPreviewContext, useKit } from "../provider";
import { SurfaceApp, SurfaceCard, SurfaceText } from "./surface-card";
import type { SurfaceIdentity } from "./surface-content";
import { notificationCopy } from "./surface-copy";

export type NotificationContent = { title: string; body?: string | null };
export type NotificationRow = NotificationContent & { id: string; unread: boolean };
type OpenDelivery = (id: string) => void;

function DeliveryControl({
  children,
  label,
  onPress,
}: {
  children: ReactNode;
  label: string;
  onPress?: (() => void) | undefined;
}) {
  return (
    <YStack
      minHeight={minimumTouchSize}
      {...(onPress && {
        accessibilityRole: "button",
        accessibilityLabel: label,
        onPress,
        cursor: "pointer",
        pressStyle: { backgroundColor: "$raised" },
        focusVisibleStyle: {
          outlineColor: "$accent",
          outlineStyle: "solid",
          outlineWidth: component.base.strongBorder,
        },
        ...webActivation(onPress),
      })}
    >
      {children}
    </YStack>
  );
}

/** Mount over a positioned phone frame. The host owns delivery, focus and the landing. */
export function KitNotificationPush({
  app,
  delivery,
  onOpen,
}: {
  app: SurfaceIdentity;
  delivery: NotificationContent & { id: string };
  onOpen?: OpenDelivery;
}) {
  const { environment } = useKit();
  return (
    <YStack
      position="absolute"
      top={environment.insets.top + space.lg}
      left={space.lg}
      right={space.lg}
      zIndex={zIndex.overlay}
      role="region"
      aria-label={notificationCopy.push}
    >
      <DeliveryControl
        label={[app.name, delivery.title, delivery.body].filter(Boolean).join(". ")}
        onPress={onOpen && (() => onOpen(delivery.id))}
      >
        <SurfaceCard cue={undefined}>
          <SurfaceApp app={app} />
          <SurfaceText title={delivery.title} body={delivery.body ?? undefined} heading="title" />
        </SurfaceCard>
      </DeliveryControl>
    </YStack>
  );
}

/** Rows are rendered in host order and never mark themselves read. */
export function KitNotificationInbox({
  title,
  empty,
  unreadLabel,
  rows,
  onOpen,
}: {
  title: string;
  empty: string;
  unreadLabel: string;
  rows: readonly NotificationRow[];
  onOpen?: OpenDelivery;
}) {
  return (
    <YStack role="region" aria-label={title} gap={space.lg}>
      <KitText role="heading" part={null}>
        {title}
      </KitText>
      {rows.length ? (
        <YStack role="list" gap={space.sm}>
          {rows.map(({ id, title, body, unread }) => (
            <YStack
              key={id}
              role="listitem"
              borderRadius={radius.md}
              backgroundColor={unread ? "$accentSoft" : "$surface"}
              borderWidth={component.base.borderWidth}
              borderColor="$line"
            >
              <DeliveryControl
                label={[title, unread && unreadLabel, body].filter(Boolean).join(". ")}
                onPress={onOpen && (() => onOpen(id))}
              >
                <XStack gap={space.md} alignItems="center" padding={space.md}>
                  <YStack gap={space.xs} flex={component.base.bodyFlex} minWidth={component.base.none}>
                    <SurfaceText title={title} body={body ?? undefined} />
                    {unread && (
                      <KitText role="caption" tone="accent" part={null}>
                        {unreadLabel}
                      </KitText>
                    )}
                  </YStack>
                  {onOpen && <KitIcon name="chevron_right" scale="sm" tone="muted" decorative />}
                </XStack>
              </DeliveryControl>
            </YStack>
          ))}
        </YStack>
      ) : (
        <KitText tone="muted" part={null}>
          {empty}
        </KitText>
      )}
    </YStack>
  );
}

/** A read-only sheet: the host supplies and dismisses the mock, nothing is sent. */
export function KitNotificationMessage({
  kind,
  app,
  content,
}: {
  kind: "email" | "sms";
  app: SurfaceIdentity;
  content: NotificationContent;
}) {
  const { label, note, icon } = notificationCopy[kind];
  return (
    <YStack
      role="region"
      aria-label={label}
      position="absolute"
      left={component.base.none}
      right={component.base.none}
      bottom={component.base.none}
      zIndex={zIndex.sheet}
    >
      <SheetPreviewContext.Provider value>
        <KitSheet title={label} closeLabel={label}>
          <SurfaceCard cue={undefined}>
            <SurfaceApp app={app} />
            <SurfaceText title={content.title} body={content.body ?? undefined} />
          </SurfaceCard>
          <XStack minHeight={size.icon.sm} gap={space.sm} alignItems="center">
            <KitIcon name={icon} tone="muted" scale="sm" decorative />
            <KitText part={null} tone="muted">
              {note}
            </KitText>
          </XStack>
        </KitSheet>
      </SheetPreviewContext.Provider>
    </YStack>
  );
}
