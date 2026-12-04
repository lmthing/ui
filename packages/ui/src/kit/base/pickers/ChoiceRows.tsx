import { useLayoutEffect, useRef, useState } from "react";
import { XStack, YStack, type TamaguiElement } from "tamagui";
import { space } from "../../../catalog";
import { useVariantDensity } from "../../provider";
import { KitText } from "../text";
import { PickCell } from "./PickCell";

type Choice<T> = { value: T; label: string; name?: string; current?: boolean };
type KeyEvent = { key: string; preventDefault(): void };

/** The index a key moves to inside rows of `columns`, or undefined for keys the group does not own. */
export function choiceKeyTarget(key: string, index: number, count: number, columns: number) {
  const next: Record<string, number> = {
    ArrowLeft: index - 1,
    ArrowRight: index + 1,
    ArrowUp: index - columns,
    ArrowDown: index + columns,
    Home: 0,
    End: count - 1,
  };
  const target = next[key];
  return target === undefined ? undefined : Math.max(0, Math.min(count - 1, target));
}

/**
 * A labelled group of local choices in equal rows, one tab stop with arrow keys inside it (a roving
 * focus), the chosen one filled. Used for hours, minutes and day periods.
 */
export function ChoiceRows<T>({
  label,
  choices,
  selected,
  columns,
  shape = "wide",
  onChoose,
}: {
  label: string;
  choices: readonly Choice<T>[];
  selected: T | undefined;
  columns: number;
  shape?: "wide" | "segment";
  onChoose?: ((value: T) => void) | undefined;
}) {
  // Density sets the space between rows; columns stay close so six fit a 320px phone.
  const gap = space[useVariantDensity().gap];
  const chosen = choices.findIndex((choice) => choice.value === selected);
  const [focus, setFocus] = useState<number>();
  const at = focus ?? Math.max(0, chosen);
  const cells = useRef<(TamaguiElement | null)[]>([]);
  useLayoutEffect(() => {
    if (focus !== undefined) (cells.current[focus] as { focus?: () => void } | null)?.focus?.();
  }, [focus]);
  const rows = Array.from({ length: Math.ceil(choices.length / columns) }, (_, row) =>
    choices.slice(row * columns, row * columns + columns),
  );
  return (
    <YStack gap={gap} role="group" aria-label={label}>
      <KitText role="caption" tone="muted" part={null}>
        {label}
      </KitText>
      {rows.map((row, rowIndex) => (
        <XStack key={rowIndex} gap={space.xs}>
          {Array.from({ length: columns }, (_, column) => {
            const index = rowIndex * columns + column;
            const choice = row[column];
            if (!choice) return <YStack key={column} flex={1} aria-hidden />;
            return (
              <PickCell
                key={column}
                shape={shape}
                label={choice.label}
                {...(choice.name ? { name: choice.name } : {})}
                selected={index === chosen}
                current={choice.current ?? false}
                focusable={index === at}
                cellRef={(node) => {
                  cells.current[index] = node;
                }}
                onKeyDown={(event: KeyEvent) => {
                  const target = choiceKeyTarget(event.key, index, choices.length, columns);
                  if (target === undefined) return;
                  event.preventDefault();
                  setFocus(target);
                }}
                onPress={onChoose && (() => onChoose(choice.value))}
              />
            );
          })}
        </XStack>
      ))}
    </YStack>
  );
}
