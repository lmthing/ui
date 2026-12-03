import type { ReactNode, Ref } from "react";
import { XStack, YStack, isWeb } from "tamagui";
import {
  component,
  radius,
  shellActionSlots,
  shellComponentId,
  size,
  space,
  type IconName,
} from "../../catalog";
import { KitAction, KitTabBar, KitText } from "../base";
import { PartScope } from "../part";
import { KitHostChrome, KitVisualOnly, useKit, useKitStyle, useWords } from "../provider";
import { KitDrawer, type KitDrawerProps } from "./KitDrawer";

const placeTabLimit = 5;

export type ScreenShellAction = {
  label: string;
  icon: IconName;
  /** Relative to `${screen}/shell`; a slot keeps its address when the other slot is absent. */
  address: (typeof shellActionSlots)[number];
};
export type ScreenShellTab = {
  label: string;
  icon: IconName;
  goto: string;
  count?: number | undefined;
};
export type ScreenShellProps = {
  screen: string;
  title: string;
  /** For the host to focus on arrival or when the original Back target no longer exists. */
  titleFocusRef?: Ref<{ focus(): void }> | undefined;
  back: boolean;
  actions?: readonly ScreenShellAction[];
  present: "page" | "sheet";
  tabs?: readonly ScreenShellTab[];
  /** Zero-based index into the place tabs. */
  at?: number;
  /** Controlled host-only menu. Back takes precedence on detail pages; sheets never open it. */
  drawer?: Omit<KitDrawerProps, "screen" | "onNavigate"> & { onOpen(): void };
  /** Only tabs supply a destination. The host decides what Back, Close and action slots do. */
  onTap?: (address: string, goto?: string) => void;
  children: ReactNode;
};

function ShellButton({ address, icon, label }: { address: string; icon: IconName; label: string }) {
  const { interactive } = useKit();
  return (
    <KitAction
      part={address}
      icon={icon}
      a11y={label}
      kind="quiet"
      goto={address}
      contentParts={{}}
      disabled={!interactive}
    />
  );
}

export function ScreenShell({
  screen,
  title,
  titleFocusRef,
  back,
  actions,
  present,
  tabs,
  at = 0,
  drawer,
  onTap,
  children,
}: ScreenShellProps) {
  const { insets, keyboardHeight } = useKit().environment;
  const { frame } = useKitStyle();
  const { words } = useWords();
  const gutter = space[frame.gutter];
  const horizontal = {
    paddingLeft: Math.max(gutter, insets.left),
    paddingRight: Math.max(gutter, insets.right),
  };
  const sheet = present === "sheet";
  const corner = radius[frame.corner];
  const bottom = keyboardHeight ? 0 : insets.bottom;
  const menu = !sheet && !back ? drawer : undefined;
  const covered = Boolean(menu?.open);
  const placeTabs = !drawer && !sheet && tabs?.length ? tabs.slice(0, placeTabLimit) : undefined;
  return (
    <YStack
      flex={1}
      minHeight={0}
      overflow="hidden"
      backgroundColor={sheet ? "$surface" : "$bg"}
      {...(sheet ? { borderTopLeftRadius: corner, borderTopRightRadius: corner } : {})}
    >
      <YStack
        flex={1}
        minHeight={0}
        pointerEvents={covered ? "none" : "auto"}
        {...(covered
          ? {
              "aria-hidden": true,
              ...(isWeb ? { inert: true } : { importantForAccessibility: "no-hide-descendants" as const }),
            }
          : {})}
      >
        <KitVisualOnly active={covered}>
          <PartScope screen={screen} component={shellComponentId} rev={1} state="filled">
            <KitHostChrome
              onLink={
                ((onTap || menu) &&
                  ((_target, address) => {
                    if (menu && address === `${screen}/shell/menu`) menu.onOpen();
                    else onTap?.(address);
                  })) ||
                undefined
              }
            >
              <YStack
                flexShrink={0}
                backgroundColor="$surface"
                borderBottomWidth={component.base.borderWidth}
                borderBottomColor="$line"
                paddingTop={sheet ? space.sm : insets.top}
              >
                {sheet && (
                  <YStack
                    alignSelf="center"
                    width={component.base.grabberWidth}
                    height={space.xs}
                    borderRadius={radius.pill}
                    backgroundColor="$muted"
                    aria-hidden
                    accessibilityElementsHidden
                  />
                )}
                <XStack
                  alignItems="center"
                  gap={space.xs}
                  minHeight={size.control.lg + space.xs}
                  paddingVertical={space.xs}
                  {...horizontal}
                >
                  {back && <ShellButton address="back" icon="chevron_left" label={words.backLabel} />}
                  {menu && <ShellButton address="menu" icon="menu" label={words.menuLabel} />}
                  <YStack flex={1} minWidth={0} accessibilityRole="header">
                    <KitText
                      role="heading"
                      part="title"
                      {...(titleFocusRef ? { focusRef: titleFocusRef } : {})}
                      breakLongWords
                    >
                      {title}
                    </KitText>
                  </YStack>
                  {shellActionSlots.map((address) => {
                    const action = actions?.find((entry) => entry.address === address);
                    return action && <ShellButton key={address} {...action} />;
                  })}
                  {sheet && <ShellButton address="close" icon="close" label={words.closeLabel} />}
                </XStack>
              </YStack>
            </KitHostChrome>
          </PartScope>
          <YStack flex={1} minHeight={0} paddingBottom={placeTabs ? 0 : bottom}>
            {children}
          </YStack>
          {placeTabs && (
            <YStack flexShrink={0} backgroundColor="$surface" paddingBottom={bottom} {...horizontal}>
              <PartScope screen={screen} component={shellComponentId} rev={1} state="filled">
                <KitHostChrome onLink={onTap && ((goto, address) => onTap(address, goto))}>
                  <KitTabBar
                    at={at}
                    tabs={placeTabs.map((tab, index) => ({ ...tab, id: `r${index + 1}` }))}
                  />
                </KitHostChrome>
              </PartScope>
            </YStack>
          )}
        </KitVisualOnly>
      </YStack>
      {menu && <KitDrawer {...menu} screen={screen} onNavigate={onTap} />}
    </YStack>
  );
}
