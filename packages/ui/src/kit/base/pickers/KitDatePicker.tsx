import { useLayoutEffect, useRef, useState } from "react";
import { XStack, YStack, type TamaguiElement } from "tamagui";
import { component, space } from "../../../catalog";
import { useWords } from "../../provider";
import { KitText } from "../text";
import { KitWeekGrid } from "../time";
import {
  addDays,
  dayName,
  dayNumber,
  monthCells,
  monthOf,
  monthTitle,
  sameDayIn,
  weekEdges,
  weekStartOf,
  weekdayHeadings,
} from "./calendar-math";
import { PickButton } from "./PickButton";
import { PickCell } from "./PickCell";

type KeyEvent = { key: string; shiftKey?: boolean; preventDefault(): void };

/** Where a grid key moves the focused day, or undefined for keys the grid does not own. */
export function dayKeyTarget(
  key: string,
  date: string,
  firstDay: ReturnType<typeof weekStartOf>,
  shift = false,
) {
  const [start, end] = weekEdges(date, firstDay);
  const moves: Record<string, () => string> = {
    ArrowLeft: () => addDays(date, -1),
    ArrowRight: () => addDays(date, 1),
    ArrowUp: () => addDays(date, -7),
    ArrowDown: () => addDays(date, 7),
    Home: () => start,
    End: () => end,
    PageUp: () => sameDayIn(date, shift ? -12 : -1),
    PageDown: () => sameDayIn(date, shift ? 12 : 1),
  };
  return moves[key]?.();
}

/**
 * A month grid for choosing one calendar date: month title with previous and next steps, weekday
 * initials from the screen language's first weekday, today ringed and the chosen day filled. Arrow keys,
 * Home, End and Page Up/Down move between days; Enter or a tap picks. Writes nothing itself: `onPick`
 * receives `YYYY-MM-DD`.
 */
export function KitDatePicker({
  value,
  today,
  autoFocus = false,
  onPick,
}: {
  value?: string | undefined;
  today: string;
  /** Move focus to the chosen (or today's) day when the grid opens. */
  autoFocus?: boolean;
  onPick?: ((date: string) => void) | undefined;
}) {
  const { lang, words } = useWords();
  const copy = words.fieldPicker;
  const firstDay = weekStartOf(lang);
  const [focus, setFocus] = useState(value ?? today);
  const [month, setMonth] = useState(monthOf(focus));
  const [moved, setMoved] = useState(autoFocus);
  const cells = useRef(new Map<string, TamaguiElement>());
  useLayoutEffect(() => {
    if (moved) (cells.current.get(focus) as { focus?: () => void } | undefined)?.focus?.();
  }, [focus, month, moved]);
  const step = (months: number) => {
    const next = sameDayIn(focus, months);
    setFocus(next);
    setMonth(monthOf(next));
  };
  const keyDown = (date: string) => (event: KeyEvent) => {
    const target = dayKeyTarget(event.key, date, firstDay, event.shiftKey);
    if (!target) return;
    event.preventDefault();
    setFocus(target);
    setMonth(monthOf(target));
    setMoved(true);
  };
  const headings = weekdayHeadings(lang, firstDay);
  const title = monthTitle(month, lang);
  return (
    <YStack gap={space.xs} role="group" aria-label={title}>
      <XStack alignItems="center" justifyContent="space-between" gap={space.xs}>
        <PickButton label={copy.previousMonth} icon="chevron_left" iconOnly onPress={() => step(-1)} />
        <YStack flex={1} minWidth={component.base.none} alignItems="center">
          <KitText role="label" part={null} align="center" live="polite">
            {title}
          </KitText>
        </YStack>
        <PickButton label={copy.nextMonth} icon="chevron_right" iconOnly onPress={() => step(1)} />
      </XStack>
      <KitWeekGrid
        initials={headings.map(({ initial }) => initial)}
        cells={monthCells(month, firstDay).map(
          (date) =>
            date && (
              <PickCell
                key={date}
                label={dayNumber(date, lang)}
                name={date === today ? copy.todayName(dayName(date, lang)) : dayName(date, lang)}
                selected={date === value}
                current={date === today}
                focusable={date === focus}
                cellRef={(node) => {
                  if (node) cells.current.set(date, node);
                  else cells.current.delete(date);
                }}
                onKeyDown={keyDown(date)}
                onPress={onPick && (() => onPick(date))}
              />
            ),
        )}
      />
    </YStack>
  );
}
