import { useState } from "react";
import { useControlValue } from "../../interact";
import { Input, XStack, YStack, isWeb } from "tamagui";
import { component, size, space, type as typography, type KitStyle } from "../../../catalog";
import { useKitStyle, useVariantDensity } from "../../provider";
import { useComponentState, usePart } from "../../part";
import { KitIcon, KitText, shifted } from "../text";
import { KitLayoutText } from "../layout";
import { useInputBinding, type InputProps } from "./edit";
import { fieldType, isRuledField, useFieldFinish } from "./field-finish";

export const inputRadius = (
  kind: InputProps["kind"],
  shift: KitStyle["radiusShift"],
  corner: KitStyle["frame"]["corner"] = "md",
) => shifted(kind === "search" ? "lg" : corner, shift);

function useInputLayout({ kind, icon, inset, compact, trailingTarget }: InputProps) {
  const spacing = useVariantDensity();
  const lead = icon ?? (kind === "search" ? "search" : undefined);
  const leadWidth = lead ? size.icon.md + space.sm : component.base.none;
  const end = compact ? space.sm : space.md;
  const trail = trailingTarget ? component.base.none : end;
  const start =
    inset === "avatar" ? size.avatar.md + space[spacing.gap] - leadWidth - component.base.borderWidth : end;
  return { lead, start, end: trail, captionStart: start + leadWidth + component.base.borderWidth };
}

type OpenKey = { nativeEvent: { key: string; altKey?: boolean }; preventDefault(): void };

function pickerOpeners(open: InputProps["onOpenPicker"]) {
  if (!open) return {};
  // On native a tap opens the picker only: the soft keyboard stays down (Android and iOS honour this prop).
  if (!isWeb) return { onPressIn: () => open("pointer"), showSoftInputOnFocus: false };
  return {
    onClick: () => open("pointer"),
    // React Native Web reports key presses on a text input through onKeyPress.
    onKeyPress: (event: OpenKey) => {
      if (!event.nativeEvent.altKey || event.nativeEvent.key !== "ArrowDown") return;
      event.preventDefault();
      open("keyboard");
    },
  };
}

function TextControl({
  address,
  onFocusChange,
  hint,
  value,
  focused,
  kind = "text",
  label,
  ...options
}: InputProps & {
  address: ReturnType<typeof usePart>;
  focused: boolean;
  onFocusChange: (focused: boolean) => void;
}) {
  const ks = useKitStyle();
  const { role, loading, disabled, editable, props } = useInputBinding({
    address,
    hint,
    value,
    kind,
    focused,
    ...options,
  });
  return (
    <Input
      {...((options.part !== null ? address : {}) as Record<string, unknown>)}
      {...(pickerOpeners(options.onOpenPicker) as object)}
      flex={1}
      unstyled
      {...(isWeb && { outlineStyle: "none" })}
      role={role as never}
      aria-label={label ?? hint}
      placeholder={hint}
      placeholderTextColor="$muted"
      color={options.inactive ? "$muted" : "$text"}
      {...fieldType(ks)}
      paddingBottom={isRuledField(ks.frame.field) ? space.sm : undefined}
      {...(kind === "number" && options.action === "set"
        ? { textAlign: "right", fontVariant: ["tabular-nums"] }
        : {})}
      fontSize={typography.body.size}
      lineHeight={typography.body.lineHeight}
      minHeight={size.control.md}
      {...(options.compact ? { width: component.base.none, minWidth: size.control.md } : {})}
      {...(options.onOpenPicker || options.trailing ? { minWidth: component.base.none } : {})}
      readOnly={!editable}
      editable={editable}
      {...(disabled || loading ? { disabled: true } : {})}
      aria-disabled={disabled || undefined}
      {...(props as object)}
      onFocus={() => {
        props.onFocus();
        onFocusChange(true);
      }}
      onBlur={() => {
        if ("onBlur" in props) props.onBlur?.();
        onFocusChange(false);
      }}
      {...(loading ? ({ opacity: component.base.none, pointerEvents: "none" } as object) : {})}
    />
  );
}

/**
 * A one-line input with textbox, searchbox, or numeric set spinbutton semantics.
 * Date set textboxes commit only complete calendar dates in YYYY-MM-DD.
 * It can show a leading icon and placeholder and is at least 44px tall (default part `field`).
 * Read-only unless the host is interactive.
 */
export function KitInput(props: InputProps) {
  const { part = "field", caption, label, kind, inactive } = props;
  const ks = useKitStyle();
  const ruled = isRuledField(ks.frame.field);
  const { lead, start, end, captionStart } = useInputLayout(props);
  const loading = useComponentState() === "loading";
  const [focused, setFocused] = useState(false);
  const finish = useFieldFinish(loading, inactive);
  const address = usePart(part ?? undefined, !loading && part !== null);
  const error = useControlValue<string | undefined>(`${address.testID}/$error`, undefined);
  const name = label ?? caption;
  return (
    <YStack aria-busy={loading || undefined} aria-hidden={loading || undefined}>
      {!!caption && (
        <YStack paddingLeft={captionStart} paddingBottom={space.xs}>
          <KitLayoutText line={{ text: caption, role: "caption", tone: "muted" }} />
        </YStack>
      )}
      <XStack
        alignItems="center"
        gap={props.trailingTarget && !lead ? component.base.none : space.sm}
        minHeight={size.control.md}
        paddingLeft={ruled && !props.inset && !caption ? component.base.none : start}
        paddingRight={end}
        borderRadius={ruled ? component.base.none : inputRadius(kind, ks.radiusShift, ks.frame.corner)}
        {...finish}
        {...(props.visibleBoundary && { borderColor: "$muted" })}
        {...(focused &&
          !loading &&
          !props.disabled &&
          (isWeb
            ? {
                outlineColor: "$accent",
                outlineStyle: "solid",
                outlineWidth: component.base.strongBorder,
                outlineOffset: component.base.strongBorder,
              }
            : !inactive && { borderColor: "$accent" }))}
      >
        {lead && (
          <YStack
            opacity={loading ? component.base.none : undefined}
            marginBottom={ruled ? space.sm : undefined}
          >
            <KitIcon name={lead} tone="muted" decorative />
          </YStack>
        )}
        <TextControl
          {...props}
          address={address}
          focused={focused}
          onFocusChange={setFocused}
          {...(name === undefined ? {} : { label: name })}
        />
        {props.trailing}
      </XStack>
      {error && !loading && (
        <KitText role="caption" tone="bad" part={null}>
          {error}
        </KitText>
      )}
    </YStack>
  );
}
