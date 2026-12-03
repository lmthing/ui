import { XStack, YStack, isWeb, styled } from "tamagui";
import { ChevronDown, ChevronUp } from "@tamagui/lucide-icons";
import { component, pickerKey, radius, size, space, type as typography } from "../../../catalog";
import type { IconName } from "../../../catalog";
import { useControlValue } from "../../interact";
import { useKit, useKitStyle } from "../../provider";
import { PartContext, useComponentState, usePart, usePartContext } from "../../part";
import { KitIcon, KitText, shifted, surfaceOf } from "../text";
type OptionProps = {
  title: string;
  sub?: string | undefined;
  icon?: IconName | undefined;
  value?: string | undefined;
  badge?: string | undefined;
  on: boolean;
  multi: boolean;
  look: "cards" | "list";
  /** Reserve the leading icon column across all options when any option has an icon. */
  reserveIcon?: boolean;
};
function OptionMark({ multi, on }: Pick<OptionProps, "multi" | "on">) {
  const ks = useKitStyle();
  return (
    <YStack
      width={size.icon.md}
      height={size.icon.md}
      borderRadius={multi ? shifted("sm", ks.radiusShift) : radius.pill}
      borderWidth={component.base.strongBorder}
      borderColor={on ? "$accent" : "$muted"}
      backgroundColor={on ? "$accent" : "transparent"}
      alignItems="center"
      justifyContent="center"
      aria-hidden
    >
      {on && <KitIcon name="check" tone="onAccent" scale="sm" decorative />}
    </YStack>
  );
}
function OptionHeader({ title, icon, value, on, multi, look, reserveIcon }: OptionProps) {
  return (
    <XStack gap={space.md} alignItems="flex-start">
      {(reserveIcon || icon) && (
        <YStack width={size.icon.lg} height={typography.body.lineHeight} justifyContent="center">
          {icon && <KitIcon name={icon} tone={on ? "accent" : "muted"} scale="lg" part="icon" />}
        </YStack>
      )}
      <YStack flex={1} minWidth={component.base.none}>
        <KitText role="body" part="title" breakLongWords naturalWrap>
          {title}
        </KitText>
      </YStack>
      <XStack gap={space.sm} height={typography.body.lineHeight} alignItems="center">
        {value && (
          <KitText role="number" numberScale="compact" tabular part="value" lines={1}>
            {value}
          </KitText>
        )}
        {look === "list" ? (
          <OptionMark multi={multi} on={on} />
        ) : (
          <YStack width={size.icon.md}>
            {on && <KitIcon name="check" tone="accent" scale="md" decorative />}
          </YStack>
        )}
      </XStack>
    </XStack>
  );
}
function OptionOutline() {
  const ks = useKitStyle();
  return (
    <YStack
      position="absolute"
      top={component.base.none}
      bottom={component.base.none}
      left={component.base.none}
      right={component.base.none}
      borderRadius={shifted("md", ks.radiusShift)}
      borderWidth={component.base.strongBorder}
      borderColor="$accent"
      pointerEvents="none"
      aria-hidden
    />
  );
}
function Option(props: OptionProps) {
  const { title, icon, badge, sub, on, multi, look, reserveIcon } = props;
  const ks = useKitStyle();
  const address = usePart();
  const kit = useKit();
  const card = look === "cards";
  return (
    <YStack
      {...address}
      gap={component.base.none}
      minHeight={size.control.md}
      paddingVertical={space[ks.density.rowPad]}
      paddingHorizontal={space.md}
      borderRadius={shifted("md", ks.radiusShift)}
      {...(card ? surfaceOf(ks.surface) : {})}
      {...(card && on ? { backgroundColor: "$accentSoft" } : {})}
      accessibilityRole={multi ? "checkbox" : "radio"}
      {...(kit.interactive && kit.controller ? { onPress: () => kit.controller!.press(address.testID) } : {})}
      aria-checked={on}
      accessibilityLabel={title}
    >
      <OptionHeader {...props} />
      {(badge || sub) && (
        <YStack
          gap={space.xs}
          paddingLeft={reserveIcon || icon ? component.base.optionLead : component.base.none}
        >
          {badge && (
            <KitText role="caption" tone="accent" part="badge">
              {badge}
            </KitText>
          )}
          {sub && (
            <KitText role="caption" tone="muted" part="sub">
              {sub}
            </KitText>
          )}
        </YStack>
      )}
      {card && on && <OptionOutline />}
    </YStack>
  );
}
type PickerProps = { title: string; choices: readonly string[]; selected?: string | undefined };
const PickerRow = styled(XStack, {
  alignItems: "center",
  justifyContent: "space-between",
  minHeight: size.control.md,
  paddingHorizontal: space.md,
  gap: space.sm,
  borderWidth: component.base.none,
  backgroundColor: "transparent",
});
const button = isWeb
  ? ({ tag: "button", type: "button", outlineOffset: -component.base.strongBorder } as const)
  : {};
function Picker({ title, choices, selected }: PickerProps) {
  const { screen, component: instance, item } = usePartContext();
  const kit = useKit();
  const corners = shifted("md", useKitStyle().radiusShift);
  const loading = useComponentState() === "loading";
  const address = usePart("root", !loading);
  const open = useControlValue<string | undefined>(`${screen}/${instance}/${pickerKey}`, undefined);
  if (loading) return <PickerRow aria-hidden backgroundColor="$line" borderRadius={corners} />;
  const actions = kit.interactive && choices.length ? kit.controller?.actionsAt(address.testID) : undefined;
  const enabled = !!actions?.includes("press");
  const canChoose = !!actions?.includes("select");
  const expanded = Boolean(actions && open === item);
  const Chevron = expanded ? ChevronUp : ChevronDown;
  const press = () => kit.controller!.act({ address: address.testID, action: "press" });
  const choose = (value: string) => {
    if (kit.controller!.act({ address: address.testID, action: "select", value }).ok)
      (address.ref.current as { focus?: () => void } | null)?.focus?.();
  };
  return (
    <YStack borderRadius={corners} backgroundColor="$raised" overflow="hidden">
      <PickerRow
        {...button}
        {...address}
        backgroundColor={selected ? "$accentSoft" : "transparent"}
        accessibilityRole="button"
        aria-expanded={expanded}
        {...(!isWeb ? { accessibilityState: { disabled: !enabled, expanded } } : {})}
        disabled={!enabled}
        onPress={enabled ? press : undefined}
      >
        <KitText role="label" part={null} children={selected ? `${title}: ${selected}` : title} />
        <Chevron color="$muted" size={size.icon.sm} aria-hidden />
      </PickerRow>
      {expanded && (
        <YStack role="group" aria-label={title}>
          {choices.map((label) => (
            <PickerRow
              key={label}
              {...button}
              accessibilityRole="button"
              aria-pressed={label === selected}
              {...(!isWeb
                ? { accessibilityState: { disabled: !canChoose, selected: label === selected } }
                : {})}
              disabled={!canChoose}
              onPress={canChoose ? () => choose(label) : undefined}
            >
              <KitText role="label" part={null} children={label} />
              {label === selected && <KitIcon name="check" tone="accent" scale="sm" decorative />}
            </PickerRow>
          ))}
        </YStack>
      )}
    </YStack>
  );
}
export function KitOption({ item, ...props }: { item: string } & (OptionProps | PickerProps)) {
  const context = usePartContext();
  const child = "choices" in props ? <Picker {...props} /> : <Option {...props} />;
  return <PartContext.Provider value={{ ...context, item }}>{child}</PartContext.Provider>;
}
