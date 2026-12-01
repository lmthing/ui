import { XStack, YStack, isWeb } from "tamagui";
import { badgeLine, component, radius, size, space, type IconName } from "../../../catalog";
import { useKit, useWords } from "../../provider";
import { minimumTouchSize, webActivation } from "../../a11y";
import { PartContext, usePart, usePartContext } from "../../part";
import { KitIcon } from "../text";
import { KitText } from "../text";

type Tab = { id: string; icon: IconName; label: string; goto: string; count?: number | undefined };
const webTab = { tag: "button", type: "button" } as const;
const tabFocus = {
  outlineColor: "$accent",
  outlineStyle: "solid",
  outlineWidth: component.base.strongBorder,
  outlineOffset: -component.base.strongBorder,
} as const;

function TabGlyph({ tab, on }: { tab: Tab; on: boolean }) {
  const { lang } = useWords();
  const badge = tab.count ? badgeLine(tab.count, lang) : undefined;
  return (
    <XStack alignItems="center" minHeight={size.control.sm} gap={space.xs}>
      <YStack
        alignItems="center"
        justifyContent="center"
        width={badge ? size.icon.lg + space.xs : size.control.lg}
        height={size.avatar.sm}
        borderRadius={radius.pill}
        borderWidth={component.base.borderWidth}
        borderColor={on ? "$accent" : "transparent"}
        backgroundColor={on ? "$accentSoft" : undefined}
      >
        <KitIcon name={tab.icon} tone={on ? "accent" : "muted"} part="icon" />
      </YStack>
      {badge && (
        <YStack
          minWidth={size.icon.sm}
          paddingHorizontal={space.sm - component.base.strongBorder}
          paddingVertical={space.xs}
          borderRadius={radius.pill}
          backgroundColor={on ? "$accent" : "$raised"}
        >
          <KitText role="caption" tone={on ? "onAccent" : "text"} align="center" part="badge" tabular>
            {badge}
          </KitText>
        </YStack>
      )}
    </XStack>
  );
}

function TabItem({ tab, on }: { tab: Tab; on: boolean }) {
  const { lang } = useWords();
  const kit = useKit();
  const part = usePart();
  const onPress = kit.interactive && kit.onLink ? () => kit.onLink?.(tab.goto, part.testID) : undefined;
  return (
    <YStack
      {...part}
      {...(isWeb && onPress ? webTab : {})}
      flex={1}
      flexBasis={component.base.none}
      minWidth={isWeb ? "min-content" : minimumTouchSize}
      maxWidth="100%"
      minHeight={size.control.lg}
      alignItems="center"
      justifyContent="flex-start"
      gap={space.xs}
      paddingVertical={space.sm}
      backgroundColor="transparent"
      borderWidth={component.base.none}
      focusVisibleStyle={tabFocus}
      accessibilityRole="tab"
      aria-selected={on}
      accessibilityLabel={tab.count ? `${tab.label}, ${badgeLine(tab.count, lang)}` : tab.label}
      {...(onPress ? { onPress } : {})}
      {...webActivation(onPress)}
    >
      <YStack minWidth={minimumTouchSize} alignItems="center">
        <TabGlyph {...{ tab, on }} />
      </YStack>
      <YStack maxWidth="100%" {...(isWeb ? { style: { overflowWrap: "break-word" } as never } : {})}>
        <KitText
          role="caption"
          tone={on ? "accent" : "muted"}
          {...(on ? { emphasis: "strong" } : {})}
          part="label"
          align="center"
        >
          {tab.label}
        </KitText>
      </YStack>
    </YStack>
  );
}

/**
 * The bottom navigation: 2 to 5 equal tabs on the surface under a top rule, icon over label, the
 * selected one (`at`) with an accent pill and selected accessibility state. Each tab is an item
 * (`root`, `icon`, `label`), role tab, and goes to its `goto` when pressed.
 */
export function KitTabBar({ tabs, at }: { tabs: readonly Tab[]; at: number }) {
  const context = usePartContext();
  return (
    <XStack
      {...usePart()}
      backgroundColor="$surface"
      borderTopWidth={component.base.borderWidth}
      borderTopColor="$line"
      paddingHorizontal={space.xs}
      flexWrap="wrap"
      accessibilityRole="tablist"
    >
      {tabs.map((tab, index) => (
        <PartContext.Provider key={tab.id} value={{ ...context, item: tab.id }}>
          <TabItem tab={tab} on={index === at} />
        </PartContext.Provider>
      ))}
    </XStack>
  );
}
