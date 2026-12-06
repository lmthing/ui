import type { ReactNode } from "react";
import { YStack } from "tamagui";
import { webActivation } from "../../a11y";
import { PartContext, usePart, usePartContext } from "../../part";
import { useKit } from "../../provider";

type KitItemProps = {
  /** The row's item id (`r1`, ...): the address segment of every part drawn inside. */
  item: string;
  /** Set by the host when this row opens something; the kit dispatches the press by address. */
  goto?: string | undefined;
  /** What a screen reader says for the row when it can be pressed. */
  label: string;
  children: ReactNode;
};

/**
 * One row of a list as an addressed item (trial parts T5): it owns the item's `root` part, and parts drawn
 * inside take the item's address. When the host gives the row a `goto`, the whole row presses its `root` the way
 * `KitRow` does (the controller by address, else the host's link). The component never handles the press itself.
 */
export function KitItem({ item, goto, label, children }: KitItemProps) {
  const context = usePartContext();
  return (
    <PartContext.Provider value={{ ...context, item }}>
      <ItemRoot goto={goto} label={label}>
        {children}
      </ItemRoot>
    </PartContext.Provider>
  );
}

function ItemRoot({ goto, label, children }: Omit<KitItemProps, "item">) {
  const kit = useKit();
  const address = usePart("root");
  const press =
    goto && kit.interactive
      ? kit.controller
        ? () => void kit.controller!.press(address.testID)
        : () => kit.onLink?.(goto, address.testID)
      : undefined;
  return (
    <YStack
      {...address}
      {...(press
        ? {
            accessibilityRole: "link" as const,
            accessibilityLabel: label,
            onPress: press,
            cursor: "pointer",
            ...webActivation(press, false),
          }
        : {})}
    >
      {children}
    </YStack>
  );
}
