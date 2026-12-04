import { useControlValue, useDateEdit, useNumericControl } from "../../../interact";
import { useState, type ReactNode } from "react";
import { isWeb } from "tamagui";
import { clock, fieldTimeLine, isoDateTime, snapNumber, type IconName } from "../../../../catalog";
import { dayPeriods, parseTypedTime } from "../../pickers";
import { useKit } from "../../../provider";
import { useComponentState, type usePart } from "../../../part";

export type InputProps = {
  hint: string;
  value?: string | undefined;
  kind?: "text" | "search" | "number" | "date" | "time" | "email" | "phone";
  icon?: IconName | undefined;
  /** Null reserves the loading drawing without an address. */
  part?: string | null;
  label?: string;
  /** Fit paired columns without reducing the addressed control's touch target. */
  compact?: boolean;
  /** Reserve the same text rail as a row with an avatar lead. */
  inset?: "avatar";
  /** Optional visible caption, aligned with the editable text rather than the frame. */
  caption?: string;
  /** Muted, unraised hours that remain editable before their day is enabled. */
  inactive?: boolean;
  /** Keep the boundary visible on a soft surrounding surface. */
  visibleBoundary?: boolean;
  /** Display the supplied live value, not a per-address edit or draft. */
  projected?: boolean;
  /** Show temporal values in the screen language outside the active editor. */
  localizeTime?: boolean;
  action?: "type" | "set";
  disabled?: boolean;
  min?: number | undefined;
  max?: number | undefined;
  step?: number | undefined;
  /** Private text belongs to its mounted control, not the controller. */
  privateEntry?: { value: string; onChange: (value: string) => void; masked: boolean };
  trailing?: ReactNode;
  /** The trailing slot is its own 44px target and carries its own inset. */
  trailingTarget?: boolean;
  /** A date or time field opens its picker from a tap on the box or Alt+Down. */
  onOpenPicker?: ((how: "pointer" | "keyboard") => void) | undefined;
};

function useInputEdit(props: InputProps, address: string, declared: boolean) {
  const kit = useKit();
  return (text: string) => {
    if (props.disabled) return;
    const numeric = props.kind === "number" && text.trim() !== "" && Number.isFinite(Number(text));
    let value = numeric ? Number(text) : text;
    if (typeof value === "number") {
      const min = props.min ?? -Infinity,
        max = props.max ?? Infinity;
      const step = props.step;
      if (step && declared) value = snapNumber(value, min, max, step);
      else if (step && step > 0 && Number.isFinite(step)) {
        const origin = props.min ?? 0;
        const first = Math.ceil((min - origin) / step),
          last = Math.floor((max - origin) / step);
        value = Number(
          (origin + Math.min(last, Math.max(first, Math.round((value - origin) / step))) * step).toPrecision(
            15,
          ),
        );
      }
      value = Math.min(max, Math.max(min, value));
    }
    if (props.action === "set") kit.controller?.act({ address, action: "set", value });
    else
      kit.controller?.edit(
        address,
        numeric && (props.min !== undefined || props.max !== undefined || props.step !== undefined)
          ? String(value)
          : text,
      );
  };
}

function numericRange(value: string | undefined, { min, max }: Pick<InputProps, "min" | "max">) {
  const now = String(value ?? "").trim() ? Number(value) : NaN;
  return {
    "aria-valuenow": Number.isFinite(now) ? now : undefined,
    "aria-valuemin": Number.isFinite(min) ? min : undefined,
    "aria-valuemax": Number.isFinite(max) ? max : undefined,
  };
}

function privateBinding(entry: NonNullable<InputProps["privateEntry"]>, editable: boolean) {
  return {
    value: entry.value,
    onChangeText: editable ? entry.onChange : undefined,
    secureTextEntry: entry.masked,
    type: entry.masked ? "password" : "text",
    autoComplete: "off",
    autoCapitalize: "none",
    autoCorrect: false,
    spellCheck: false,
  };
}

function useTemporalEdit(
  enabled: boolean | undefined,
  kind: NonNullable<InputProps["kind"]>,
  value: string | undefined,
  focused: boolean,
  lang: string,
) {
  const [draft, setDraft] = useState<{ original: string; typed: string }>();
  if (!enabled || (kind !== "date" && kind !== "time" && kind !== "text")) return undefined;
  const formatted = value && fieldTimeLine(value, kind, lang);
  if (formatted === value && !draft && kind === "text") return undefined;
  return {
    type: "text",
    value: focused && draft ? draft.typed : formatted,
    selectTextOnFocus: formatted !== value,
    finish: () => setDraft(undefined),
    toWire(next: string) {
      const original = draft?.original ?? value ?? "";
      setDraft({ original, typed: next });
      // A time of day can be typed as people say it ("9:30 pm", "2130"); the wire keeps HH:MM.
      if (kind === "time" && (original === "" || clock.safeParse(original).success))
        return parseTypedTime(next, dayPeriods(lang)) ?? next;
      const offset = original.match(/(?:Z|[+-]\d{2}:\d{2})$/)?.[0];
      return offset && isoDateTime.safeParse(`${next}${offset}`).success ? `${next}${offset}` : next;
    },
  };
}

export function useInputBinding({
  address,
  hint,
  value,
  kind = "text",
  focused,
  ...options
}: InputProps & { address: ReturnType<typeof usePart>; focused: boolean }) {
  const kit = useKit();
  const stored = useControlValue(address.testID, value ?? "");
  const draft = useControlValue<string | undefined>(`${address.testID}/$draft`, undefined);
  const loading = useComponentState() === "loading";
  const numericSet = kind === "number" && options.action === "set";
  const numeric = useNumericControl(address.testID, numericSet && !loading);
  if (numeric) options = { ...options, min: numeric.min, max: numeric.max, step: numeric.step };
  if (numeric === null) options = { ...options, disabled: true };
  const edit = useInputEdit({ hint, kind, ...options }, address.testID, !!numeric);
  const editable = kit.interactive && !options.disabled && !loading;
  const dateSet = kind === "date" && options.action === "set";
  const shown = numeric
    ? String(numeric.value ?? "")
    : options.projected
      ? (value ?? "")
      : editable && kit.controller
        ? (draft ?? stored)
        : value;
  const dateEdit = useDateEdit(address.testID, shown, dateSet && editable);
  const { toWire, finish, ...temporal } =
    useTemporalEdit(options.localizeTime, kind, shown, focused, kit.lang) ?? {};
  const onChangeText =
    editable && kit.controller ? (next: string) => edit(toWire ? toWire(next) : next) : undefined;
  const role = loading ? undefined : numericSet ? "spinbutton" : kind === "search" ? "searchbox" : "textbox";
  const privateEntry = options.privateEntry;
  return {
    role,
    loading,
    disabled: options.disabled,
    editable,
    props: {
      ...(numericSet && !loading ? numericRange(shown, options) : {}),
      onFocus: () => kit.nativeHost?.ensureVisible?.(address.ref.current),
      ...(dateSet ? dateEdit : { value: shown, onChangeText }),
      ...inputKind(kind),
      ...temporal,
      ...(finish ? { onBlur: finish } : {}),
      ...(privateEntry ? privateBinding(privateEntry, editable) : {}),
      ...(numericSet ? { type: "number" } : {}),
      ...(dateSet ? { type: "text", autoCorrect: false, autoCapitalize: "none" } : {}),
      min: options.min,
      max: options.max,
      step: options.step,
      ...(isWeb && dateSet && !loading ? { "data-set-kind": "date" } : {}),
    },
  };
}

function inputKind(kind: NonNullable<InputProps["kind"]>) {
  if (kind === "email")
    return {
      type: "email",
      inputMode: "email",
      keyboardType: "email-address",
      autoCapitalize: "none",
      autoCorrect: false,
    };
  if (kind === "phone") return { type: "tel", inputMode: "tel", keyboardType: "phone-pad" };
  return {
    type: kind === "number" ? "text" : kind,
    inputMode: kind === "number" ? "decimal" : undefined,
    keyboardType: kind === "number" ? "decimal-pad" : "default",
  };
}
