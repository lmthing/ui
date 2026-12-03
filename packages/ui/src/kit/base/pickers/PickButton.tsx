import type { Ref } from "react";
import { XStack, isWeb, type TamaguiElement } from "tamagui";
import { component, radius, size, space, type IconName } from "../../../catalog";
import { minimumTouchSize } from "../../a11y";
import { KitIcon, KitText } from "../text";

/** A picker's own local button: month steps, a step back, Today and Done. Never an agent address. */
export function PickButton({
  label,
  name,
  icon,
  iconOnly = false,
  kind = "quiet",
  onPress,
  buttonRef,
  expanded,
}: {
  label: string;
  /** The spoken name when it says more than the visible label. */
  name?: string;
  icon?: IconName;
  iconOnly?: boolean;
  kind?: "primary" | "quiet";
  onPress?: (() => void) | undefined;
  buttonRef?: Ref<TamaguiElement>;
  expanded?: boolean;
}) {
  const primary = kind === "primary";
  return (
    <XStack
      ref={buttonRef}
      {...(isWeb ? ({ tag: "button", type: "button" } as object) : {})}
      alignItems="center"
      justifyContent="center"
      gap={space.xs}
      minWidth={minimumTouchSize}
      minHeight={minimumTouchSize}
      paddingHorizontal={iconOnly ? component.base.none : space.md}
      paddingVertical={component.base.none}
      borderWidth={component.base.none}
      borderRadius={iconOnly ? radius.pill : radius.sm}
      backgroundColor={primary ? "$accent" : "transparent"}
      accessibilityRole="button"
      {...(iconOnly || name ? { accessibilityLabel: name ?? label } : {})}
      {...(expanded === undefined
        ? {}
        : isWeb
          ? { "aria-expanded": expanded }
          : { accessibilityState: { expanded } })}
      cursor={onPress ? "pointer" : undefined}
      hoverStyle={primary ? {} : { backgroundColor: "$accentSoft" }}
      pressStyle={primary ? {} : { backgroundColor: "$accentSoft" }}
      focusVisibleStyle={{
        outlineColor: "$accent",
        outlineStyle: "solid",
        outlineWidth: component.base.strongBorder,
        outlineOffset: component.base.borderWidth,
      }}
      onPress={onPress}
    >
      {icon && (
        <KitIcon
          name={icon}
          tone={
            primary
              ? "onAccent"
              : !iconOnly
                ? "accent"
                : expanded === undefined
                  ? "text"
                  : expanded
                    ? "accent"
                    : "muted"
          }
          decorative
        />
      )}
      {!iconOnly && (
        <KitText role="label" tone={primary ? "onAccent" : "accent"} part={null}>
          {label}
        </KitText>
      )}
    </XStack>
  );
}
