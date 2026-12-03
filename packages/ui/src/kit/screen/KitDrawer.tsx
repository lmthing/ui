import { useLayoutEffect, useRef, useState } from "react";
import { ScrollView, XStack, YStack, isWeb } from "tamagui";
import {
  badgeLine,
  component,
  durations,
  elevation,
  motionProfiles,
  radius,
  shellComponentId,
  size,
  space,
  zIndex,
  type IconName,
} from "../../catalog";
import { webActivation, useModalFocus } from "../a11y";
import { KitIcon, KitText } from "../base";
import { useSwipe } from "../interact";
import { animateNumber } from "../motion";
import { PartScope, announceMotionSettled, usePart } from "../part";
import { KitVisualOnly, useKit, useWords } from "../provider";
import { drawerGroups } from "./drawer-groups";

export type DrawerPlace = {
  id: string;
  icon: IconName;
  label: string;
  goto: string;
  count?: number;
  group?: string;
};
export type KitDrawerProps = {
  screen: string;
  open: boolean;
  appName: string;
  role: string;
  places: readonly DrawerPlace[];
  selected: string;
  footer?: DrawerPlace;
  direction?: "ltr" | "rtl";
  onClose(): void;
  onNavigate?: ((address: string, goto: string) => void) | undefined;
};

/** Host-only navigation; never a catalog definition or a Writer choice. */
export function KitDrawer(props: KitDrawerProps) {
  const { environment, motion } = useKit();
  const [progress, setProgress] = useState(props.open ? 1 : 0);
  const current = useRef(progress);
  useLayoutEffect(() => {
    const target = props.open ? 1 : 0;
    const update = (value: number) => {
      current.current = value;
      setProgress(value);
    };
    if (environment.agentMode) return update(target);
    if (current.current === target) return;
    return animateNumber(
      current.current,
      target,
      update,
      environment.reduceMotion ? { duration: durations.fast } : { spring: motionProfiles[motion].spring },
    );
  }, [props.open, environment.agentMode, environment.reduceMotion, motion]);
  if (!props.open && progress === 0) return null;
  return (
    <PartScope screen={props.screen} component={shellComponentId} rev={1} state="filled">
      <KitVisualOnly active={!props.open}>
        <DrawerPanel {...props} progress={progress} />
      </KitVisualOnly>
    </PartScope>
  );
}

function DrawerRow({ place, selected, onPress }: { place: DrawerPlace; selected: boolean; onPress(): void }) {
  const part = usePart(`drawer/${place.id}`);
  const { interactive } = useKit();
  const { lang } = useWords();
  const badge = place.count !== undefined ? badgeLine(place.count, lang) : undefined;
  const press = interactive ? onPress : undefined;
  return (
    <XStack
      {...part}
      {...(isWeb ? ({ tag: "button", type: "button" } as const) : {})}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${place.label}, ${badge}` : place.label}
      aria-current={selected ? "page" : undefined}
      {...(!isWeb ? { accessibilityState: { selected, disabled: !interactive } } : {})}
      onPress={press}
      {...webActivation(press)}
      disabled={!interactive}
      minHeight={size.control.lg}
      paddingHorizontal={space.md}
      paddingVertical={space.sm}
      alignItems="center"
      gap={space.md}
      borderRadius={radius.md}
      borderWidth={component.base.borderWidth}
      borderColor={selected ? "$accent" : "transparent"}
      backgroundColor={selected ? "$accentSoft" : "transparent"}
      focusVisibleStyle={{
        outlineColor: "$accent",
        outlineWidth: component.base.strongBorder,
        outlineStyle: "solid",
      }}
      pressStyle={{ opacity: component.base.disabledOpacity }}
    >
      <KitIcon name={place.icon} decorative tone={selected ? "accent" : "muted"} />
      <YStack flex={1} minWidth={0}>
        <KitText
          part={null}
          role="body"
          tone={selected ? "accent" : "text"}
          emphasis={selected ? "strong" : "normal"}
          breakLongWords
        >
          {place.label}
        </KitText>
      </YStack>
      {badge !== undefined && (
        <YStack
          paddingHorizontal={space.sm}
          paddingVertical={space.xs}
          borderRadius={radius.pill}
          backgroundColor={selected ? "$accent" : "$raised"}
        >
          <KitText part={null} role="caption" tone={selected ? "onAccent" : "text"} tabular>
            {badge}
          </KitText>
        </YStack>
      )}
      {selected && <KitIcon name="check" decorative tone="accent" />}
    </XStack>
  );
}

function DrawerPanel({
  open,
  appName,
  role,
  places,
  selected,
  footer,
  onClose,
  onNavigate,
  direction = "ltr",
  screen,
  progress,
}: KitDrawerProps & { progress: number }) {
  const { interactive, environment } = useKit();
  const { words } = useWords();
  const focus = useModalFocus(onClose, `${screen}/shell/menu`, open && interactive);
  const panel = usePart("drawer");
  const close = usePart("drawer_close");
  const scrim = usePart("drawer_scrim");
  const rtl = direction === "rtl";
  const swiping = useRef(false);
  const swipe = useSwipe("horizontal", open && interactive, (direction) => {
    swiping.current = true;
    if (direction === (rtl ? "right" : "left")) onClose();
  });
  useLayoutEffect(() => {
    if (progress === 1 && isWeb && panel.ref.current) announceMotionSettled(panel.ref.current as HTMLElement);
  }, [progress, panel.ref]);
  const choose = (place: DrawerPlace) => {
    if (swiping.current) return;
    onClose();
    onNavigate?.(`${screen}/shell/drawer/${place.id}`, place.goto);
  };
  const dismiss = interactive ? onClose : undefined;
  return (
    <YStack
      fullscreen
      bottom={environment.keyboardHeight}
      zIndex={zIndex.sheet}
      pointerEvents={open ? "auto" : "none"}
      data-drawer-state={open ? "open" : "exiting"}
      onPointerDown={(event) => event.stopPropagation()}
      onTouchStart={(event) => event.stopPropagation()}
      {...(!open
        ? {
            "aria-hidden": true,
            ...(isWeb ? { inert: true } : { importantForAccessibility: "no-hide-descendants" as const }),
          }
        : {})}
    >
      <YStack
        {...scrim}
        fullscreen
        backgroundColor="$text"
        opacity={component.base.skeletonOpacity * progress}
        onPress={dismiss}
        aria-hidden
      />
      <YStack
        {...panel}
        ref={(node) => {
          panel.ref.current = node;
          focus.current = node;
        }}
        role="dialog"
        aria-modal
        aria-label={appName}
        {...(!isWeb ? { accessibilityViewIsModal: open } : {})}
        {...(isWeb ? { tabIndex: -1, style: { touchAction: "pan-y" } } : {})}
        position="absolute"
        top={0}
        bottom={0}
        {...(rtl ? { right: 0 } : { left: 0 })}
        width={component.Drawer.width}
        maxWidth={component.Drawer.maxWidth}
        backgroundColor="$surface"
        shadowColor="$text"
        shadowRadius={elevation.sheet.shadowRadius}
        shadowOpacity={elevation.sheet.shadowOpacity}
        elevation={elevation.sheet.elevation}
        x={environment.reduceMotion ? 0 : (rtl ? 1 : -1) * component.Drawer.width * (1 - progress)}
        opacity={environment.reduceMotion && !open ? 0 : 1}
        paddingTop={environment.insets.top}
        paddingBottom={environment.insets.bottom}
        {...swipe.handlers}
        onPointerDownCapture={() => {
          swiping.current = false;
        }}
        onTouchStartCapture={() => {
          swiping.current = false;
        }}
        onKeyDownCapture={() => {
          swiping.current = false;
        }}
      >
        <XStack padding={space.lg} gap={space.sm} alignItems="flex-start">
          <YStack flex={1} minWidth={0} gap={space.xs}>
            <KitText part={null} role="heading" breakLongWords>
              {appName}
            </KitText>
            <KitText part={null} role="caption" tone="muted" breakLongWords>
              {role}
            </KitText>
          </YStack>
          <YStack
            {...close}
            {...(isWeb ? ({ tag: "button", type: "button" } as const) : {})}
            accessibilityRole="button"
            accessibilityLabel={words.closeLabel}
            disabled={!interactive}
            onPress={dismiss}
            {...webActivation(dismiss)}
            minWidth={size.control.md}
            minHeight={size.control.md}
            alignItems="center"
            justifyContent="center"
            backgroundColor="transparent"
            borderWidth={0}
            borderRadius={radius.md}
            focusVisibleStyle={{
              outlineColor: "$accent",
              outlineWidth: component.base.strongBorder,
              outlineStyle: "solid",
            }}
          >
            <KitIcon name="close" decorative />
          </YStack>
        </XStack>
        <ScrollView
          flex={1}
          minHeight={0}
          onScroll={() => {
            if (isWeb && panel.ref.current) announceMotionSettled(panel.ref.current as HTMLElement);
          }}
        >
          <YStack paddingHorizontal={space.sm} paddingBottom={space.md} gap={space.lg}>
            {drawerGroups(places).map((group) => (
              <YStack key={group.label} gap={space.xs}>
                {Boolean(group.label) && (
                  <YStack paddingHorizontal={space.md} paddingTop={space.sm}>
                    <KitText part={null} role="caption" tone="muted" emphasis="strong" breakLongWords>
                      {group.label}
                    </KitText>
                  </YStack>
                )}
                {group.places.map((place) => (
                  <DrawerRow
                    key={place.id}
                    place={place}
                    selected={place.id === selected}
                    onPress={() => choose(place)}
                  />
                ))}
              </YStack>
            ))}
          </YStack>
        </ScrollView>
        {footer && (
          <YStack borderTopWidth={component.base.borderWidth} borderTopColor="$line" padding={space.sm}>
            <DrawerRow place={footer} selected={footer.id === selected} onPress={() => choose(footer)} />
          </YStack>
        )}
      </YStack>
    </YStack>
  );
}
