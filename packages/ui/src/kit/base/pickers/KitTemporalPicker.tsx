import { createContext, useEffect, useRef, useState } from "react";
import { XStack, YStack, isWeb, type TamaguiElement } from "tamagui";
import { component, motionProfiles, space } from "../../../catalog";
import { useReveal } from "../../motion";
import { useKit, useWords } from "../../provider";
import { dayName, dayShort, deviceNow } from "./calendar-math";
import { KitDatePicker } from "./KitDatePicker";
import { KitTimePicker, pickerMinuteStep } from "./KitTimePicker";
import { PickButton } from "./PickButton";
import { readTemporal, writeTemporal } from "./temporal-value";
import { revealPicker } from "./reveal-picker";

export type TemporalStep = "date" | "time";

/** Gallery and screenshot frames: draw a field's picker open at a fixed today, time and step. */
export const PickerPreviewContext = createContext<
  { today: string; now: string; step?: TemporalStep } | undefined
>(undefined);
type KeyEvent = { key: string; preventDefault(): void };

/**
 * The picker a date or time field opens under itself. A date picks on one tap; a time, or a field
 * holding an instant (date then time in one flow), finishes with Done. Escape closes without writing.
 * `onCommit` receives the value in the form the field already validates (`YYYY-MM-DD`, `HH:MM`, or the
 * instant with its source offset kept).
 */
export function KitTemporalPicker({
  kind,
  value,
  today,
  now,
  step: initialStep,
  autoFocus = false,
  reveal = false,
  onCommit,
  onClose,
}: {
  kind: "date" | "time";
  value: string | undefined;
  /** Today as `YYYY-MM-DD` and the time to start from as `HH:MM`; default the device clock. */
  today?: string | undefined;
  now?: string | undefined;
  step?: TemporalStep | undefined;
  autoFocus?: boolean;
  /** Opened by the person: scroll so it shows whole (not in a gallery frame drawn open). */
  reveal?: boolean;
  onCommit?: ((value: string) => void) | undefined;
  onClose?: (() => void) | undefined;
}) {
  const kit = useKit();
  const { lang, words } = useWords();
  const copy = words.fieldPicker;
  const device = deviceNow(pickerMinuteStep);
  const parts = readTemporal(value);
  const withDate = kind === "date";
  const withTime = kind === "time" || parts.instant;
  const [step, setStep] = useState<TemporalStep>(initialStep ?? (withDate ? "date" : "time"));
  const [date, setDate] = useState(parts.date);
  const [time, setTime] = useState(parts.time ?? now ?? device.time);
  const still = kit.environment.agentMode || kit.environment.reduceMotion;
  const progress = useReveal("open", !still, { spring: motionProfiles[kit.motion].spring });
  const day = today ?? device.date;
  const pick = (picked: string) => {
    if (!withTime) return onCommit?.(writeTemporal({ date: picked, offset: "", instant: false })!);
    setDate(picked);
    setStep("time");
  };
  const done = () => {
    const wire = parts.instant ? writeTemporal({ ...parts, date: date ?? day, time }) : time;
    if (wire) onCommit?.(wire);
  };
  const shownDate = date ?? day;
  const frame = useRef<TamaguiElement>(null);
  const { nativeHost } = kit;
  useEffect(() => {
    const node = frame.current;
    if (!reveal || !node) return;
    if (!isWeb) {
      nativeHost?.ensureVisible?.(node);
      return;
    }
    const id = requestAnimationFrame(() => revealPicker(node as unknown as HTMLElement));
    return () => cancelAnimationFrame(id);
  }, [reveal, nativeHost]);
  return (
    <YStack
      ref={frame}
      gap={space.md}
      paddingTop={space.xs}
      opacity={progress}
      y={(1 - progress) * -space.sm}
      {...((isWeb
        ? {
            onKeyDown: (event: KeyEvent) => {
              if (event.key !== "Escape") return;
              event.preventDefault();
              onClose?.();
            },
          }
        : {}) as object)}
    >
      <YStack height={component.base.borderWidth} backgroundColor="$line" aria-hidden />
      {step === "date" ? (
        <KitDatePicker value={date} today={day} autoFocus={autoFocus} onPick={onCommit && pick} />
      ) : (
        <>
          {withDate && (
            <XStack>
              <PickButton
                label={dayShort(shownDate, lang)}
                name={copy.changeDate(dayName(shownDate, lang))}
                icon="chevron_left"
                onPress={() => setStep("date")}
              />
            </XStack>
          )}
          <KitTimePicker value={time} {...(onCommit ? { onChange: setTime } : {})} />
        </>
      )}
      <XStack justifyContent="space-between" alignItems="center" gap={space.sm}>
        <PickButton label={words.cancelLabel} onPress={onClose} />
        {step === "date" && <PickButton label={copy.today} onPress={onCommit && (() => pick(day))} />}
        {step === "time" && <PickButton label={copy.done} kind="primary" onPress={onCommit && done} />}
      </XStack>
    </YStack>
  );
}
