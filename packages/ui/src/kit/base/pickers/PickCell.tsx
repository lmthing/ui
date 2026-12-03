import type { Ref } from "react";
import { YStack, isWeb, type TamaguiElement } from "tamagui";
import { component, radius, size } from "../../../catalog";
import { KitText } from "../text";

type KeyEvent = { key: string; preventDefault(): void };

/**
 * One local choice in a picker: a 44px tall target (at least 40px wide, so seven fit a 320px phone)
 * with an accent fill when chosen and an accent ring for now or today. It is not an agent address:
 * the picker writes its result through the field's own part.
 */
export function PickCell({
  label,
  name,
  selected,
  current = false,
  onPress,
  shape = "round",
  focusable = true,
  cellRef,
  onKeyDown,
}: {
  label: string;
  /** The spoken name when it says more than the visible label. */
  name?: string;
  selected: boolean;
  /** Today in a month, or the current period. */
  current?: boolean;
  onPress?: (() => void) | undefined;
  shape?: "round" | "wide";
  /** False keeps the cell out of the tab order (roving focus in a grid). */
  focusable?: boolean;
  cellRef?: Ref<TamaguiElement>;
  onKeyDown?: (event: KeyEvent) => void;
}) {
  const round = shape === "round";
  return (
    <YStack
      ref={cellRef}
      {...(isWeb ? ({ tag: "button", type: "button" } as object) : {})}
      flex={1}
      minWidth={component.base.dayMinWidth}
      {...(round ? { maxWidth: size.control.md } : {})}
      height={size.control.md}
      alignSelf="center"
      alignItems="center"
      justifyContent="center"
      padding={component.base.none}
      borderRadius={radius.pill}
      borderWidth={component.base.strongBorder}
      borderColor={current && !selected ? "$accent" : "transparent"}
      backgroundColor={selected ? "$accent" : round ? "transparent" : "$raised"}
      accessibilityRole="button"
      accessibilityLabel={name ?? label}
      aria-pressed={selected}
      {...(!isWeb ? { accessibilityState: { selected } } : {})}
      {...(isWeb && !focusable ? { tabIndex: -1 } : {})}
      cursor={onPress ? "pointer" : undefined}
      hoverStyle={selected ? {} : { backgroundColor: "$accentSoft" }}
      pressStyle={selected ? {} : { backgroundColor: "$accentSoft" }}
      focusVisibleStyle={{
        outlineColor: "$accent",
        outlineStyle: "solid",
        outlineWidth: component.base.strongBorder,
        outlineOffset: component.base.borderWidth,
      }}
      onPress={onPress}
      {...((isWeb && onKeyDown ? { onKeyDown } : {}) as object)}
      {...({ "data-dense": true } as object)}
    >
      <KitText
        role="body"
        tone={selected ? "onAccent" : current ? "accent" : "text"}
        part={null}
        tabular
        {...(current || selected ? { emphasis: "strong" as const } : {})}
      >
        {label}
      </KitText>
    </YStack>
  );
}
