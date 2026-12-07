import { useId, useLayoutEffect, useState, type Ref } from "react";
import { XStack, YStack, styled, isWeb, VisuallyHidden } from "tamagui";
import {
  accentGlow,
  actionShadow,
  component,
  fontFamilies,
  layoutType,
  motion,
  radius,
  size,
  space,
  type as typography,
  type ActionName,
  type IconName,
  type KitStyle,
} from "../../../catalog";
import {
  useActionPress as useActionDispatch,
  useCopyFeedback,
  usePrivateStatusAt,
  useRevealControl,
} from "../../interact";
import { useMotionValue } from "../../motion";
import {
  useComponentState,
  usePart,
  usePartContext,
  usePartDisabled,
  usePartDisabledReason,
  usePartFocus,
  usePartLabel,
} from "../../part";
import { useKit, useKitStyle } from "../../provider";
import { minimumTouchSize, webActivation } from "../../a11y";
import { useSequenceHold, type HoldToPause } from "../controls";
import {
  KitIcon,
  KitText,
  minTwoLineWidth,
  shifted,
  textMeasurer,
  useTextStep,
  type IconTone,
  type TextTone,
} from "../text";

export type ActionKind = "primary" | "secondary" | "quiet" | "danger";
const Frame = styled(XStack, {
  alignItems: "center",
  justifyContent: "center",
  borderWidth: component.base.none,
  minHeight: minimumTouchSize,
  minWidth: minimumTouchSize,
  maxWidth: "100%",
  gap: space.sm,
  paddingVertical: space.xs,
  variants: {
    kind: {
      primary: { backgroundColor: "$accent" },
      secondary: {
        backgroundColor: "$accentSoft",
        borderColor: "$accent",
        borderWidth: component.base.borderWidth,
      },
      quiet: { backgroundColor: "transparent" },
      danger: {
        backgroundColor: "transparent",
        borderColor: "$bad",
        borderWidth: component.base.borderWidth,
      },
    },
    iconOnly: { true: { paddingHorizontal: space.xs }, false: { paddingHorizontal: space.lg } },
    loading: { true: { borderColor: "$line" } },
  } as const,
});
const toneOf: Record<ActionKind, TextTone & IconTone> = {
  primary: "onAccent",
  secondary: "accent",
  quiet: "accent",
  danger: "bad",
};
const inactiveSurface = {
  primary: "$accentSoft",
  secondary: "$raised",
  quiet: "transparent",
  danger: "$badSoft",
} as const;
type ActionProps = {
  label?: string | undefined;
  icon?: IconName | undefined;
  /** Draw the icon after the label (a forward arrow follows its word); before it otherwise. */
  iconAfter?: boolean;
  /** Decorative text mark in the same rail as a labelled action's icon. */
  mark?: string | undefined;
  kind?: ActionKind;
  /** Neutral treatment for secondary and quiet actions. */
  tone?: "accent" | "neutral" | "bad";
  align?: "start";
  goto?: string | undefined;
  part?: string | null;
  /** When supplied, only these explicit parts are drawn for the label and icon. */
  contentParts?: { label?: string; icon?: string };
  a11y?: string;
  full?: boolean;
  action?: Exclude<ActionName, "swipe" | "flip">;
  value?: string | number | boolean;
  disabled?: boolean;
  copiedLabel?: string;
  /** A visible status label inside the original, inert control while loading. */
  pendingLabel?: string;
  /** Copy from the host binding, not a rendered `value`. */
  hostCopy?: boolean;
  /** Tap still activates this part; a continuous press temporarily pauses the addressed sequence. */
  holdToPause?: HoldToPause;
  /** Return focus to this action when a sibling disappears. */
  focusRef?: Ref<{ focus(): void }>;
  /** View feedback after the local controller accepts this press. */
  onAccepted?: () => void;
};

function useActionAvailability(
  address: string,
  part: string | null,
  action: string | undefined,
  disabled: boolean,
) {
  const { interactive, controller } = useKit();
  const { component: id, item } = usePartContext();
  const hostPart = part !== null && controller?.hasHostCommandsAt?.(id, part, item !== undefined) === true;
  useLayoutEffect(
    () => (disabled && hostPart ? controller?.registerDisabledPart(address) : undefined),
    [address, controller, disabled, hostPart],
  );
  const offered =
    interactive &&
    controller &&
    (action
      ? controller.actionsAt(address, { ignoreDisabledPart: hostPart }).includes(action)
      : controller.canPress(address, { ignoreDisabledPart: hostPart }));
  const blocked = usePartDisabled(part === null ? undefined : address);
  const loading = useComponentState() === "loading" && !offered;
  return {
    loading,
    inactive: loading || disabled || blocked || Boolean(interactive && controller && !offered),
    explicitKeyboard: hostPart || id === "confirm",
  };
}

function useActionPress(
  props: {
    action: ActionProps["action"];
    value: ActionProps["value"];
    goto: ActionProps["goto"];
    onAccepted?: () => void;
  },
  address: string,
  inactive: boolean,
  explicitKeyboard: boolean,
) {
  const kit = useKit();
  const [pressed, setPressed] = useState(false);
  const settled = !kit.interactive || inactive || kit.environment.agentMode;
  useLayoutEffect(() => {
    if (settled) setPressed(false);
  }, [settled]);
  const still = settled || kit.environment.reduceMotion;
  const scale = useMotionValue(pressed && !still ? motion.pressScale : 1, still);
  const dispatch = useActionDispatch(props, address, inactive, explicitKeyboard);
  const { onPress } = dispatch;
  const feedback = !settled && kit.environment.reduceMotion && pressed;
  const clearPress = () => setPressed(false);
  const events = onPress
    ? {
        onPress,
        onPressIn: () => setPressed(true),
        onPressOut: clearPress,
        ...(isWeb ? { onPointerLeave: clearPress, onPointerCancel: clearPress, onBlur: clearPress } : {}),
      }
    : {};
  return { scale, feedback, onPress, events: { ...events, ...webActivation(onPress, true, setPressed) } };
}

function useCopyState(address: string | undefined, value: unknown, hostCopy: boolean, disabled: boolean) {
  const local = useCopyFeedback(address, hostCopy ? undefined : value, disabled, hostCopy);
  const host = usePrivateStatusAt(hostCopy ? address : undefined, "copy");
  return {
    missing: Boolean(address && !hostCopy && (typeof value !== "string" || !value.length)),
    copied: local || host === "approved",
  };
}

function useActionBehavior({
  goto,
  part = "root",
  action,
  value,
  disabled = false,
  hostCopy = false,
  holdToPause,
  onAccepted,
  focusRef,
}: ActionProps) {
  const address = usePart(part ?? undefined, part !== null);
  usePartFocus(focusRef, address.ref);
  const {
    loading,
    inactive: unavailable,
    explicitKeyboard,
  } = useActionAvailability(address.testID, part, action, disabled);
  const copy = action === "copy";
  const reveal = useRevealControl(address.testID, part === null ? "none" : action, disabled || loading);
  const feedback = useCopyState(
    copy && part !== null ? address.testID : undefined,
    value,
    hostCopy,
    loading || disabled,
  );
  const inactive = part === null || unavailable || feedback.missing;
  const handlers = useActionPress(
    { action, value, goto, ...(onAccepted ? { onAccepted } : {}) },
    address.testID,
    inactive,
    reveal || explicitKeyboard,
  );
  const blocked = usePartDisabled(holdToPause ? address.testID : undefined);
  const hold = useSequenceHold(
    holdToPause,
    address.testID,
    { tap: !inactive, hold: part !== null && !disabled && !loading && !blocked },
    () => {
      handlers.onPress?.();
    },
  );
  return {
    address,
    loading,
    inactive: inactive && !hold.enabled,
    copied: feedback.copied && !inactive,
    status: hold.status,
    feedback: handlers.feedback && !holdToPause,
    handlers: { scale: handlers.scale, ...(holdToPause ? hold.events : handlers.events) },
  };
}

function ActionMark({ mark, tone }: { mark: string; tone: TextTone }) {
  return (
    <XStack
      width={size.icon.sm}
      alignItems="center"
      justifyContent="center"
      aria-hidden
      accessibilityElementsHidden
    >
      <KitText role={layoutType.meta} tone={tone} part={null}>
        {mark}
      </KitText>
    </XStack>
  );
}

function ActionLabel({
  label,
  tone,
  part,
  align,
}: {
  label: string;
  tone: TextTone;
  part: string | null;
  align?: "start" | undefined;
}) {
  const [width, setWidth] = useState<number>();
  const font = typography[useTextStep({})(layoutType.meta)];
  const family = fontFamilies[useKitStyle().fonts.text];
  const compact =
    width !== undefined && Math.floor(minTwoLineWidth(label, textMeasurer(family, font))) > width;
  return (
    <YStack
      flexShrink={1}
      minWidth={component.base.none}
      onLayout={({ nativeEvent: { layout } }) => setWidth(layout.width)}
    >
      <KitText
        role={compact ? layoutType.caption : layoutType.meta}
        tone={tone}
        align={align ?? "center"}
        lines={2}
        breakLongWords
        part={part}
      >
        {label}
      </KitText>
    </YStack>
  );
}

function ActionContent({
  label,
  icon,
  iconAfter = false,
  mark,
  part,
  contentParts,
  tone,
  loading,
  quiet,
  align,
}: Pick<ActionProps, "label" | "icon" | "iconAfter" | "mark" | "part" | "contentParts" | "align"> & {
  tone: TextTone & IconTone;
  loading: boolean;
  quiet: boolean;
}) {
  const labelPart = contentParts ? contentParts.label : `${part}_label`;
  const iconPart = contentParts ? contentParts.icon : `${part}_icon`;
  const glyph = icon && (
    <KitIcon
      name={icon}
      tone={tone}
      scale={label ? "sm" : "md"}
      {...(iconPart ? { part: iconPart } : {})}
      decorative={loading || part === null || !iconPart}
    />
  );
  return (
    <XStack position="relative" alignItems="center" flexShrink={1} minWidth={component.base.none}>
      <XStack
        gap={space.sm}
        alignItems="center"
        flexShrink={1}
        minWidth={component.base.none}
        {...(loading ? { opacity: component.base.none, "aria-hidden": true } : {})}
      >
        {!iconAfter && glyph}
        {!icon && mark && <ActionMark mark={mark} tone={tone} />}
        {label && (
          <ActionLabel
            label={label}
            tone={tone}
            align={align}
            part={loading || part === null ? null : (labelPart ?? null)}
          />
        )}
        {iconAfter && glyph}
      </XStack>
      {loading && quiet && (
        <XStack
          position="absolute"
          width="100%"
          height={typography[layoutType.meta].size * 0.6}
          backgroundColor="$line"
          borderRadius={radius.sm}
        />
      )}
    </XStack>
  );
}

/** Shared frame geometry for the real action and its neutral loading placeholder. */
export function actionGeometry({ frame, radiusShift }: KitStyle, kind: ActionKind, standaloneIcon: boolean) {
  return {
    borderRadius: frame.action === "pill" || standaloneIcon ? radius.pill : shifted("md", radiusShift),
    minHeight:
      kind === "primary" && frame.action === "block" && !standaloneIcon
        ? size.control.lg + space.xs
        : minimumTouchSize,
  };
}

function useActionFinish(kind: ActionKind, standaloneIcon: boolean, active: boolean) {
  const style = useKitStyle();
  const glow = style.frame.action === "glow";
  const { offset, ...shadow } = actionShadow;
  return {
    ...actionGeometry(style, kind, standaloneIcon),
    ...(kind === "primary" && active
      ? {
          ...(glow ? accentGlow : shadow),
          shadowColor: glow ? "$accent" : "$text",
          shadowOffset: { width: component.base.none, height: glow ? component.base.none : offset },
        }
      : {}),
    ...(active && isWeb
      ? ({
          focusVisibleStyle: {
            outlineColor: "$accent",
            outlineStyle: "solid",
            outlineWidth: component.base.strongBorder,
            outlineOffset: component.base.strongBorder,
          },
        } as const)
      : {}),
  } as const;
}

function actionAppearance(
  props: ActionProps,
  kind: ActionKind,
  loading: boolean,
  inactive: boolean,
  copied: boolean,
) {
  const bare = kind === "quiet" || (kind === "danger" && !props.label);
  const neutral =
    props.tone === "neutral" || (props.tone === undefined && (!props.label || props.icon === "close"));
  const neutralOutline = kind === "secondary" && props.tone === "neutral";
  const quietTone = props.tone === "bad" ? "bad" : neutral ? "muted" : "accent";
  const tone = neutralOutline ? "text" : kind === "quiet" ? quietTone : toneOf[kind];
  const inactiveTone = kind === "primary" ? "text" : kind === "danger" ? "bad" : "muted";
  const captionTone = loading ? "text" : inactive ? inactiveTone : copied ? "good" : tone;
  const fill = loading ? (bare ? "transparent" : "$line") : inactiveSurface[kind];
  const frame = {
    ...(props.align === "start" ? { justifyContent: "flex-start" as const } : {}),
    borderColor: neutralOutline || (kind === "secondary" && inactive) ? "$line" : undefined,
    borderWidth: bare ? component.base.none : undefined,
    backgroundColor: inactive ? fill : copied ? "$goodSoft" : neutralOutline ? "$surface" : undefined,
  } as const;
  return { bare, captionTone, frame };
}

export function KitAction(props: ActionProps) {
  const {
    label,
    icon,
    kind = "primary",
    part = "root",
    contentParts,
    a11y,
    full,
    copiedLabel,
    pendingLabel,
    holdToPause,
  } = props;
  const { address, loading, inactive, copied, status, handlers, feedback } = useActionBehavior(props);
  const pending = loading ? pendingLabel : undefined;
  const at = part === null ? undefined : address.testID;
  usePartLabel(at, label);
  // A host-disabled control says why under itself (once per row): it does nothing, and the reason is visible.
  const reason = usePartDisabledReason(at);
  const finish = useActionFinish(kind, !label && !full, !inactive && !copied);
  const { bare, captionTone, frame } = actionAppearance(props, kind, loading, inactive, copied);
  const statusId = useId();
  return (
    <>
      {/* Retire the focused button when it becomes an inert progress indicator. */}
      <Frame
        key={pending ? "pending" : "action"}
        {...(part === null ? {} : address)}
        kind={kind}
        {...frame}
        {...finish}
        loading={loading}
        iconOnly={!label}
        alignSelf={full ? "stretch" : "flex-start"}
        accessibilityRole={loading ? (pending ? "progressbar" : undefined) : "button"}
        aria-busy={loading || undefined}
        {...(!isWeb ? { accessibilityState: { disabled: inactive } } : {})}
        {...(inactive ? { "aria-disabled": true, tabIndex: -1 } : {})}
        accessibilityLabel={pending ?? (copied ? copiedLabel : undefined) ?? a11y ?? label}
        aria-live={props.action === "copy" ? "polite" : undefined}
        aria-describedby={isWeb && status ? statusId : undefined}
        {...handlers}
        {...(feedback ? { backgroundColor: kind === "danger" ? "$badSoft" : "$raised" } : {})}
      >
        <ActionContent
          label={pending ?? (copied && label ? (copiedLabel ?? label) : label)}
          icon={pending ? undefined : copied && icon ? "check" : icon}
          iconAfter={Boolean(props.iconAfter && label)}
          mark={props.mark}
          part={loading ? null : part}
          tone={feedback && kind === "primary" ? "text" : captionTone}
          loading={loading && !pending}
          quiet={bare}
          {...(props.align ? { align: props.align } : {})}
          {...(contentParts ? { contentParts } : {})}
        />
      </Frame>
      {isWeb && holdToPause && (
        <VisuallyHidden id={statusId} aria-live="polite" aria-atomic>
          {status}
        </VisuallyHidden>
      )}
      {reason && (
        <KitText role={layoutType.caption} tone="muted" part={null}>
          {reason}
        </KitText>
      )}
    </>
  );
}

/** A separator label on the text rail of start-aligned actions with leading marks. */
export function KitActionDivider({ label, part }: { label: string; part: string }) {
  return (
    <YStack
      paddingLeft={space.lg + component.base.borderWidth + size.icon.sm + space.sm}
      paddingBottom={space.sm}
    >
      <KitText part={part} role="caption" tone="muted">
        {label}
      </KitText>
    </YStack>
  );
}
