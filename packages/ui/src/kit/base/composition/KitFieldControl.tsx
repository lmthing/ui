import { useContext, useRef, useState } from "react";
import { YStack, type TamaguiElement } from "tamagui";
import { minimumTouchSize } from "../../a11y";
import { useKit, useWords } from "../../provider";
import { formatAddress, placeholderTitle, placeholderValue } from "../../../catalog";
import { useControlValue } from "../../interact";
import { KitTemporalPicker, PickButton, PickerPreviewContext, readTemporal } from "../pickers";
import { CodeField, KitAction, KitChip, KitTrack, KitInput, PasswordField } from "../input";
import { KitSlider } from "../slider";
import { KitContent, KitIcon, KitText } from "../text";
import { KitPhoto } from "../media";
import { KitTrail } from "../helpers";
import { usePartContext } from "../../part";

export type FieldKind =
  | "text"
  | "number"
  | "date"
  | "time"
  | "choice"
  | "repeat"
  | "toggle"
  | "slider"
  | "photo"
  | "email"
  | "password"
  | "code"
  | "phone";
type FieldProps = {
  kind: FieldKind;
  label: string;
  value?: string | undefined;
  length?: number | undefined;
  /** The options of a choice or repeat, and the one that is on. */
  choices?: readonly string[] | undefined;
  chosen?: string | undefined;
};

function ChoiceField({ kind, label, choices = [], chosen }: FieldProps) {
  const pills = kind === "repeat";
  return (
    <KitTrack
      look={pills ? "pills" : "segments"}
      part="field"
      role="radiogroup"
      label={label}
      wrapAsPills={!pills}
    >
      {choices.map((option) => (
        <KitChip
          key={option}
          item={null}
          label={option}
          role="radio"
          look={pills ? "pill" : "segment"}
          on={option === chosen}
        />
      ))}
    </KitTrack>
  );
}
function ToggleField({ value, label }: FieldProps) {
  const { fieldToggle } = useWords().words;
  return (
    <KitContent
      lineRole="body"
      lead={<KitTrail kind="toggle" label={label} on={value === "on"} part="field" />}
    >
      {value && (
        <KitText role="body" part={null}>
          {value === "on" || value === "off" ? fieldToggle[value] : value}
        </KitText>
      )}
    </KitContent>
  );
}
function SliderField({ value, label }: FieldProps) {
  const number = Number(value ?? placeholderValue);
  return (
    <>
      {value && (
        <KitText role="number" numberScale="compact" tabular part={null}>
          {value}
        </KitText>
      )}
      <KitSlider
        value={number}
        label={label}
        min={Math.min(0, number)}
        max={Math.max(10, number)}
        part="field"
      />
    </>
  );
}
function PhotoField({ value, label }: FieldProps) {
  const { photoLabels } = useWords().words;
  const photo = value ?? `lib:${placeholderTitle(0).toLowerCase().replace(/ /g, "_")}`;
  return (
    <>
      <KitPhoto photo={photo} label={label} shape="wide" part="photo" />
      <KitAction label={photoLabels.add} icon="camera" kind="secondary" part="field" full />
    </>
  );
}
function TextField({ kind, label, value }: FieldProps) {
  const inputKind =
    kind === "number" || kind === "date" || kind === "time" || kind === "email" || kind === "phone"
      ? kind
      : "text";
  const icon = kind === "date" ? "calendar" : kind === "time" ? "clock" : undefined;
  return (
    <KitInput
      label={label}
      hint={label}
      value={value}
      kind={inputKind}
      icon={icon}
      part="field"
      localizeTime
    />
  );
}
/**
 * A date or time field: the formatted value in a text box that still takes typing, and a picker that
 * opens under it from a tap on the box, its expand button or Alt+Down, and writes through the same part.
 */
function TemporalField({ kind, label, value }: FieldProps) {
  const kit = useKit();
  const copy = useWords().words.fieldPicker;
  const preview = useContext(PickerPreviewContext);
  const { screen, component } = usePartContext();
  const address = formatAddress({ screen, component, part: "field" });
  const stored = useControlValue(address, value ?? "");
  const current = kit.controller ? stored || undefined : value;
  const live = Boolean(kit.interactive && kit.controller?.actionsAt(address).includes("type"));
  const [open, setOpen] = useState<false | "pointer" | "keyboard">(false);
  const toggle = useRef<TamaguiElement>(null);
  const shown = Boolean(preview) || open !== false;
  const close = () => {
    setOpen(false);
    (toggle.current as { focus?: () => void } | null)?.focus?.();
  };
  const temporal = kind === "date" ? "date" : "time";
  const both = readTemporal(current).instant;
  const icon = temporal === "date" ? "calendar" : "clock";
  const name = both ? copy.chooseDateTime : temporal === "date" ? copy.chooseDate : copy.chooseTime;
  return (
    <>
      <KitInput
        label={label}
        hint={label}
        value={value}
        kind={temporal}
        part="field"
        localizeTime
        {...(live ? { onOpenPicker: (how: "pointer" | "keyboard") => setOpen(how) } : {})}
        trailingTarget
        trailing={
          live || preview ? (
            <PickButton
              label={name}
              icon={icon}
              iconOnly
              expanded={shown}
              buttonRef={toggle}
              onPress={live ? () => (open ? close() : setOpen("keyboard")) : undefined}
            />
          ) : (
            <YStack width={minimumTouchSize} alignItems="center" aria-hidden>
              <KitIcon name={icon} tone="muted" decorative />
            </YStack>
          )
        }
      />
      {shown && (
        <KitTemporalPicker
          kind={temporal}
          value={current}
          today={preview?.today}
          now={preview?.now}
          step={preview?.step}
          autoFocus={open === "keyboard"}
          reveal={open !== false}
          onCommit={
            live
              ? (wire) => {
                  kit.controller?.edit(address, wire);
                  close();
                }
              : undefined
          }
          onClose={close}
        />
      )}
    </>
  );
}
const controls = {
  text: TextField,
  number: TextField,
  date: TemporalField,
  time: TemporalField,
  choice: ChoiceField,
  repeat: ChoiceField,
  toggle: ToggleField,
  slider: SliderField,
  photo: PhotoField,
  email: TextField,
  phone: TextField,
  password: PasswordField,
  code: CodeField,
};

/** One form field's addressed control, with the same part and actions for every kind. */
export function KitFieldControl(props: FieldProps) {
  const { screen, component, item } = usePartContext();
  const Control = controls[props.kind];
  return <Control key={`${screen}/${component}/${item ?? ""}`} {...props} />;
}
