import { YStack } from "tamagui";
import { digitsLine, fieldTimeLine, numberLine, space } from "../../../catalog";
import { useWords } from "../../provider";
import { KitText } from "../text";
import { dayPeriods, uses12Hours } from "./calendar-math";
import { ChoiceRows } from "./ChoiceRows";
import { clockOf, clockParts } from "./temporal-value";

/** Minutes between the quick minute choices; any minute can still be typed in the field. */
export const pickerMinuteStep = 5;
const columns = 6;

/**
 * A time-of-day picker that is quick for common times: the chosen time large, then hours (12 with
 * morning and afternoon, or 24, from the screen language) and minutes in steps of five. Each group is
 * one tab stop with arrow keys inside it. `onChange` receives `HH:MM`.
 */
export function KitTimePicker({
  value,
  onChange,
}: {
  value: string;
  onChange?: ((time: string) => void) | undefined;
}) {
  const { lang, words } = useWords();
  const copy = words.fieldPicker;
  const twelve = uses12Hours(lang);
  const { hour, minute } = clockParts(value);
  const set = (nextHour: number, nextMinute: number) => onChange?.(clockOf(nextHour, nextMinute));
  const afternoon = hour >= 12;
  const hours = twelve
    ? Array.from({ length: 12 }, (_, index) => (index === 0 ? 12 : index))
    : Array.from({ length: 24 }, (_, index) => index);
  const toHour = (shown: number) => (twelve ? (shown % 12) + (afternoon ? 12 : 0) : shown);
  const periods = dayPeriods(lang);
  return (
    <YStack gap={space.md}>
      <YStack alignItems="center">
        <KitText role="title" part={null} tabular live="polite">
          {fieldTimeLine(value, "time", lang)}
        </KitText>
      </YStack>
      <ChoiceRows<number>
        label={copy.hour}
        columns={columns}
        selected={hour}
        choices={hours.map((shown) => ({
          value: toHour(shown),
          label: twelve ? numberLine(shown, lang) : digitsLine(shown, 2, lang),
        }))}
        onChoose={onChange && ((next) => set(next, minute))}
      />
      {twelve && (
        <ChoiceRows<boolean>
          label={copy.dayPeriod}
          columns={2}
          shape="segment"
          selected={afternoon}
          choices={periods.map((label, index) => ({ value: index === 1, label }))}
          onChoose={onChange && ((next) => set((hour % 12) + (next ? 12 : 0), minute))}
        />
      )}
      <ChoiceRows<number>
        label={copy.minute}
        columns={columns}
        selected={minute}
        choices={Array.from({ length: 60 / pickerMinuteStep }, (_, index) => {
          const shown = index * pickerMinuteStep;
          return { value: shown, label: digitsLine(shown, 2, lang) };
        })}
        onChoose={onChange && ((next) => set(hour, next))}
      />
    </YStack>
  );
}
