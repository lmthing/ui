import { Theme, YStack, createVariable, getThemes, isWeb, styled, useThemeName } from "tamagui";
import { createContext, type ReactNode } from "react";
import {
  component,
  presets,
  space,
  variants,
  type Swatch,
  type ThemeDensity,
  type SurfaceFinish,
  type ContentAlign,
  type ContentBleed,
} from "../../../catalog";
import { useKit, useKitStyle, useVariantDensity } from "../../provider";
import { webActivation } from "../../a11y";
import { useComponentState, usePart, usePartLabel } from "../../part";
import { NativeClipFrames, useNativeClipFrame } from "../../report";
import {
  CardStyleContext,
  EdgeMediaContext,
  groupedSurface,
  shifted,
  variantSurfaceOf,
  type CardStyle,
  type SurfaceTone,
} from "../text";

const Frame = styled(YStack, {
  variants: {
    cardStyle: {
      plain: { backgroundColor: "transparent" },
      inset: {},
      cards: { backgroundColor: "transparent" },
    },
  } as const,
});
export const CardGutterContext = createContext(false);
/** The small inset used by unpadded frames, available to continuous inside-edge drawings. */
export const CardEdgeContext = createContext(false);
type CardProps = {
  children: ReactNode;
  style?: CardStyle;
  part?: string;
  /** `inset` cards only: the preset surface (default), a `tinted` fill in the tone, or an `outlined` rule. */
  look?: "surface" | "tinted" | "outlined" | "grouped";
  /** Finish of the enclosing card. `style="cards"` stays a transparent wrapper for individual rows. */
  surface?: SurfaceFinish;
  density?: ThemeDensity;
  align?: ContentAlign;
  /** `edge` cancels the phone gutter when this card is the screen-level frame. */
  bleed?: ContentBleed;
  tone?: SurfaceTone;
  /** Clip children to the rounded corners (a photo at the top of a card). */
  clip?: boolean;
  /** Makes the whole card one link (needs `label`): one root address, press goes to `goto`. */
  goto?: string | undefined;
  label?: string;
  /** Insets the children like a row's content (for a component built from text and icons, not rows). */
  padded?: boolean;
  /** Horizontal padding for padded content; `none` keeps form controls at the screen gutter. */
  inset?: "md" | "none";
  swatch?: Swatch;
  orientation?: "opposing";
  /** Measure the card in layout pixels, unaffected by stage scaling. */
  onWidthChange?: (width: number) => void;
};

const swatchRoles = ["text", "muted", "accent", "good", "warn", "bad", "onAccent"];

function swatchTheme(parent: string, swatch?: Swatch) {
  if (!swatch) return parent;
  const name = `${parent}_swatch_${swatch}`;
  if (!getThemes()[name]) {
    const background = component.swatch[swatch];
    const channels = [1, 3, 5].map((at) => {
      const value = parseInt(background.slice(at, at + 2), 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    const luminance = channels[0]! * 0.2126 + channels[1]! * 0.7152 + channels[2]! * 0.0722;
    const bold = presets.find((preset) => preset.id === "bold")!;
    const foreground = luminance > 0.179 ? bold.roles.dark.bg : bold.roles.light.surface;
    const theme = { ...getThemes()[parent] };
    for (const role of swatchRoles) {
      theme[role] = createVariable({
        key: role,
        name: role,
        val: role === "onAccent" ? background : foreground,
      });
    }
    getThemes()[name] = theme;
  }
  return name;
}

function swatchCss(swatch: Swatch, theme: string) {
  const properties = swatchRoles.map((role) => `--${role}:${getThemes()[theme]![role]!.val}`);
  return `.kit-swatch-${swatch}{${properties.join(";")}}`;
}

function CardChildren({ loading, children }: { loading: boolean; children: ReactNode }) {
  return loading ? (
    <YStack
      opacity={component.base.none}
      aria-hidden
      accessibilityElementsHidden
      {...(isWeb ? { style: { visibility: "hidden" } as never, inert: true } : {})}
    >
      {children}
    </YStack>
  ) : (
    <>{children}</>
  );
}

function useCardFinish({ style, look, surface, tone, density, align, bleed, padded, inset }: CardProps) {
  const ks = useKitStyle();
  const spacing = useVariantDensity(density);
  const finish =
    style === "cards"
      ? "plain"
      : (surface ?? (style === "plain" ? "plain" : look === "surface" ? "card" : look));
  const gutter = variants.bleed[bleed ?? "inset"] && ks.frame.gutter;
  const flush = finish === "plain" && inset === "none";
  return {
    ...(finish === "grouped"
      ? groupedSurface
      : variantSurfaceOf(finish ?? "card", ks.surface, tone ?? "neutral")),
    borderRadius: shifted(ks.frame.corner, ks.radiusShift),
    padding: padded && !flush ? space.md : style === "inset" && !gutter ? space.xs : component.base.none,
    ...(padded && inset === "none" ? { paddingHorizontal: component.base.none } : {}),
    gap:
      style === "cards"
        ? space[spacing.gap]
        : padded
          ? space[flush ? "xs" : spacing.contentGap]
          : component.base.none,
    ...(align === "center" ? { alignItems: variants.align.center.content } : {}),
    ...(gutter ? { marginHorizontal: -space[gutter] } : {}),
  };
}

function useCardPress(address: string, goto: CardProps["goto"], loading: boolean) {
  const kit = useKit();
  if (!kit.interactive || loading || !goto) return {};
  const onPress = () => (kit.controller ? kit.controller.press(address) : kit.onLink?.(goto, address));
  return { onPress, ...webActivation(onPress, false) };
}

export function KitCard(props: CardProps) {
  const { children, style = "inset", part = "root", clip = false, goto, label, swatch } = props;
  const root = usePart(part);
  const frameClip = useNativeClipFrame(clip, root.ref, root.onLayout);
  const loading = useComponentState() === "loading" && Boolean(swatch);
  const theme = swatchTheme(useThemeName(), swatch);
  const finish = useCardFinish({ ...props, style });
  const action = useCardPress(root.testID, goto, loading);
  usePartLabel(part === null ? undefined : root.testID, label);
  return (
    <CardStyleContext.Provider value={style}>
      <Theme name={theme}>
        <Frame
          {...root}
          onLayout={props.onWidthChange ? (event) => {
            frameClip.onLayout?.(event);
            const width = isWeb ? (root.ref.current as HTMLElement | null)?.offsetWidth : undefined;
            props.onWidthChange?.(width ?? event.nativeEvent.layout.width);
          } : frameClip.onLayout}
          cardStyle={style}
          {...finish}
          {...(props.orientation === "opposing" ? { rotate: "180deg" } : {})}
          {...(swatch
            ? {
                backgroundColor: loading ? "$line" : component.swatch[swatch],
                borderWidth: component.base.none,
                borderTopWidth: component.base.none,
              }
            : {})}
          {...(swatch && isWeb ? { className: `kit-swatch-${swatch}` } : {})}
          {...(clip ? { overflow: "hidden" as const } : {})}
          {...(frameClip.tracking ? { collapsable: false } : {})}
          accessibilityRole={loading ? undefined : goto ? "link" : label ? "group" : undefined}
          accessibilityLabel={loading ? undefined : label}
          {...action}
        >
          {swatch && isWeb && <style>{swatchCss(swatch, theme)}</style>}
          {swatch && !loading && (
            <YStack
              fullscreen
              pointerEvents="none"
              aria-hidden
              borderRadius={finish.borderRadius}
              borderWidth={component.base.borderWidth}
              borderColor={component.swatchBorder}
            />
          )}
          <CardGutterContext.Provider value={Boolean(props.padded && props.inset !== "none")}>
            <CardEdgeContext.Provider value={style === "inset" && finish.padding === space.xs}>
              <EdgeMediaContext.Provider value={props.bleed === "edge" && !props.padded}>
                <NativeClipFrames.Provider value={frameClip.frames}>
                  <CardChildren loading={loading}>{children}</CardChildren>
                </NativeClipFrames.Provider>
              </EdgeMediaContext.Provider>
            </CardEdgeContext.Provider>
          </CardGutterContext.Provider>
        </Frame>
      </Theme>
    </CardStyleContext.Provider>
  );
}
