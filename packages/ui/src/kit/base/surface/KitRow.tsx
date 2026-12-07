import { useContext, useId, useState, type ReactNode } from "react";
import { XStack, YStack, isWeb, styled, useThemeName } from "tamagui";
import {
  component,
  fontFamilies,
  size,
  space,
  type as typography,
  type AxisValue,
  type SurfaceFinish,
} from "../../../catalog";
import { useKit, useKitStyle, useVariantDensity, useWords } from "../../provider";
import { PartContext, usePart, usePartContext, usePartLabel } from "../../part";
import { minimumTouchSize, RowLabelContext, webActivation } from "../../a11y";
import {
  CardStyleContext,
  minTwoLineWidth,
  textMeasurer,
  shifted,
  tintOf,
  useTextStep,
  variantSurfaceOf,
  type SurfaceTone,
  type TextFinish,
  type TextTone,
} from "../text";
import { KitStateMark, RowDecoration, RowGroupLead, RowStatusRule } from "../layout";
import { RowOutcome, type RowOutcomeProps } from "./RowOutcome";
const Frame = styled(XStack, { alignItems: "center", minHeight: minimumTouchSize });
const Content = styled(XStack, {
  flex: component.base.bodyFlex,
  minWidth: component.base.none,
  alignItems: "flex-start",
});
// Leading and trailing items centre on the title's first line, not on the middle of the text stack.
// Taller items (a 44px touch target) overflow the line equally above and below.
const Edge = styled(YStack, { alignSelf: "flex-start", justifyContent: "center", alignItems: "center" });
type LineRole = keyof typeof typography;
type RowProps = {
  children: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  /** A separate disclosure mark that stays on the end rail when the status stacks. */
  end?: ReactNode;
  trailingAlign?: "line" | "row";
  /** Reserve room for the text rail when a passive accessory can wrap. */
  trailingWidth?: "accessory";
  /** Stack a passive status below its title when the two cannot share a rail. */
  statusLabel?: string | undefined;
  statusWarning?: boolean | undefined;
  goto?: string | undefined;
  label: string;
  lineRole?: LineRole;
  role?: "text" | "button" | "group";
  /** A row that opens in place (role `button`): whether its content is shown. */
  expanded?: boolean;
  /** Shift the leading and text slots one level; the row and trailing edge stay put. */
  indent?: 0 | 1;
  selected?: boolean;
  tone?: SurfaceTone | undefined;
  rowTone?: TextTone | "neutral" | undefined;
  surface?: SurfaceFinish | undefined;
  mark?: AxisValue<"mark"> | undefined;
  /** Centre on the first line or whole row; `start` lets a leading text column grow from the first line. */
  leadingAlign?: "line" | "row" | "start";
  /** Center the content column when a media or accessory slot is taller. */
  centerContent?: boolean;
  /** Reserve the same avatar-width leading column for every row in a mixed list. */
  leadingWidth?: "avatar" | undefined;
  /** An inset-free, tightly spaced row inside an already padded surface. */
  inline?: boolean;
  /** Shrink a passive inline row to its contents. Interactive rows keep the touch target. */
  fitContent?: boolean;
  addressed?: boolean;
  part?: string | null;
  /** Horizontal inset: `md` (a row in a card) or `none` (a cell in a `KitGrid`, which spaces its own columns). */
  inset?: "md" | "none";
} & TextFinish;
function rowTint(tone: TextTone | undefined) {
  if (!tone) return {};
  if (tone === "text" || tone === "muted") return { backgroundColor: "$raised" } as const;
  return {
    backgroundColor: tintOf(tone === "accent" || tone === "onAccent" ? "neutral" : tone).backgroundColor,
  };
}
function useRowSurface(tone: RowProps["tone"], rowTone: TextTone | undefined, surface: RowProps["surface"]) {
  const style = useContext(CardStyleContext);
  const preset = useKitStyle().surface;
  const finish = surface ?? (tone ? "tinted" : style === "cards" ? "card" : "plain");
  const semantic = rowTone === "good" || rowTone === "warn" || rowTone === "bad" ? rowTone : undefined;
  return {
    ...variantSurfaceOf(finish, preset, tone ?? (surface ? semantic : undefined) ?? "neutral"),
    ...(surface === undefined ? rowTint(rowTone) : {}),
  };
}

function useRowStatus(tone: TextTone | undefined, inset: boolean, surface: RowProps["surface"]) {
  const dark = useThemeName().includes("dark");
  const semantic = tone === "good" || tone === "warn" || tone === "bad";
  return semantic && (surface ? surface !== "tinted" : dark && inset) ? tone : null;
}

function useRowPress(address: string, part: RowProps["part"], goto: RowProps["goto"]) {
  const kit = useKit();
  if (part === null || !kit.interactive) return undefined;
  if (kit.controller) return () => kit.controller!.press(address);
  if (goto) return () => kit.onLink?.(goto, address);
}

export function Row(props: RowProps) {
  const { goto, label, role, expanded, selected } = props;
  const { tone, rowTone, surface, mark, density, emphasis, lineRole = "body" } = props;
  const { leadingAlign = "line", inline = false, addressed = true } = props;
  const groupLead = useContext(RowGroupLead);
  const leadingWidth = props.leadingWidth ?? groupLead;
  const { part = "root", inset = "md", indent } = props;
  const textStep = useTextStep({ density, emphasis });
  const line = typography[textStep(lineRole)].lineHeight;
  const ks = useKitStyle();
  const spacing = useVariantDensity(density);
  const semanticTone = rowTone === "neutral" ? undefined : rowTone;
  const status = useRowStatus(semanticTone, !inline && inset === "md", surface);
  const dimmed = !selected && mark === "muted";
  const address = usePart(part ?? "root", addressed && part !== null);
  usePartLabel(addressed && part !== null ? address.testID : undefined, label);
  const actionRole = goto ? "link" : role === "button" ? role : undefined;
  const id = useId();
  // Prefer the rendered text order for web actions; keep the caller's label as the fallback.
  const contentId = isWeb && actionRole ? id : undefined;
  const warning = useWarning(semanticTone, id);
  const dispatch = useRowPress(address.testID, part, goto);
  const press = actionRole ? dispatch : undefined;
  const [width, setWidth] = useState<number>();
  const statusLabel = props.trailing && props.statusLabel;
  const insetWidth = inline || inset === "none" ? component.base.none : space.md;
  const gap = inline ? space.xs : space[spacing.gap];
  const leadWidth = leadingWidth === "avatar" ? size.avatar.md : props.leading ? size.icon.md : 0;
  const trailingLimit =
    typeof statusLabel === "string" && width !== undefined
      ? statusRoom({
          width: width - 2 * insetWidth - gap - (leadWidth ? leadWidth + gap : 0),
          label,
          status: statusLabel,
          font: fontFamilies[ks.fonts.text],
          titleType: typography[textStep("heading")],
          badgeType: typography[textStep("caption")],
          chevron: Boolean(props.end),
          warning: Boolean(props.statusWarning),
        })
      : undefined;
  return (
    <Frame
      {...(addressed && part !== null ? address : {})}
      {...(statusLabel
        ? {
            onLayout: ({ nativeEvent: { layout } }) => {
              const node = isWeb ? (address.ref.current as HTMLElement | null) : undefined;
              setWidth(node?.offsetWidth ?? layout.width);
              if (addressed && part !== null) address.onLayout();
            },
          }
        : {})}
      {...useRowSurface(tone, semanticTone ?? (selected ? "accent" : undefined), surface)}
      paddingVertical={inline ? component.base.none : space[spacing.rowPad]}
      {...(inline && props.fitContent && !actionRole ? { minHeight: line } : {})}
      paddingHorizontal={insetWidth}
      borderRadius={shifted("md", ks.radiusShift)}
      accessibilityRole={actionRole ?? (role === "group" && label ? "group" : undefined)}
      data-kit-row={isWeb && actionRole ? "" : undefined}
      accessibilityLabel={actionRole || role === "group" ? label : undefined}
      aria-labelledby={contentId}
      {...warning.accessibility}
      aria-current={selected || undefined}
      aria-expanded={expanded}
      onPress={press}
      {...webActivation(press, actionRole !== "link")}
      {...(press ? { pressStyle: { backgroundColor: "$raised" } } : {})}
    >
      {((status && surface === undefined) || dimmed) && <RowDecoration fade />}
      <Content
        {...(contentId ? { id: contentId } : {})}
        paddingLeft={indent === 1 ? space.xl : undefined}
        gap={gap}
        minHeight={inline ? line : Math.max(line, size.control.md - space[spacing.rowPad] * 2)}
      >
        <RowTextRail
          {...props}
          {...{ groupLead, leadingAlign, leadingWidth, line }}
          warningId={warning.id}
          trailingLimit={trailingLimit}
          end={props.end}
        />
      </Content>
      {status && <RowStatusRule tone={status} />}
      {(selected || mark === "highlight" || mark === "new") && (
        <RowDecoration fresh={!selected && mark === "new"} />
      )}
    </Frame>
  );
}

function statusRoom({
  width,
  label,
  status,
  font,
  titleType,
  badgeType,
  chevron,
  warning,
}: {
  width: number;
  label: string;
  status: string;
  font: string;
  titleType: (typeof typography)[LineRole];
  badgeType: (typeof typography)[LineRole];
  chevron: boolean;
  warning: boolean;
}) {
  const available = width - Math.ceil(textMeasurer(font, titleType)(label));
  const endWidth = chevron ? size.icon.sm + space.sm : 0;
  const chrome = 2 * space.sm + (warning ? size.icon.sm + space.xs : 0);
  const badge = textMeasurer(font, badgeType);
  const statusText = status.replaceAll(" ·", "\u00a0·");
  const expected = badge(statusText) + chrome;
  // Keep short statuses on one line; a longer one can use two if the title remains whole.
  const need = expected < size.control.lg * 2 ? expected : minTwoLineWidth(statusText, badge) + chrome;
  return Math.ceil(need) + endWidth <= available ? Math.ceil(need) + component.base.strongBorder : 0;
}

function useWarning(tone: TextTone | undefined, id: string) {
  const { warningLabel } = useWords().words;
  if (tone !== "warn") return { id: undefined, accessibility: {} };
  const warning = `${id}-warning`;
  return {
    id: isWeb ? warning : undefined,
    accessibility: isWeb ? { "aria-describedby": warning } : { accessibilityHint: warningLabel },
  };
}

function RowTextRail({
  label,
  leading,
  leadingAlign = "line",
  leadingWidth,
  groupLead,
  line,
  centerContent,
  children,
  trailing,
  trailingAlign,
  trailingWidth,
  selected,
  rowTone,
  warningId,
  trailingLimit,
  end,
}: RowProps & {
  line: number;
  groupLead: RowProps["leadingWidth"];
  warningId: string | undefined;
  trailingLimit: number | undefined;
}) {
  const title = (
    <>
      {children}
      {selected && <KitStateMark kind="selected" />}
      {rowTone === "warn" && <KitStateMark kind="warning" id={warningId} />}
    </>
  );
  return (
    <RowLabelContext.Provider value={label}>
      {(leading || groupLead) && <RowLeading {...{ leading, leadingAlign, leadingWidth, line }} />}
      <RowGroupLead.Provider value={undefined}>
        <YStack
          flex={component.base.bodyFlex}
          minWidth={component.base.none}
          alignSelf={centerContent ? "center" : undefined}
        >
          {end ? (
            <XStack gap={space.sm} alignItems={centerContent ? "center" : "flex-start"}>
              <YStack flex={component.base.bodyFlex} minWidth={component.base.none}>
                {title}
              </YStack>
              {trailingLimit !== 0 && (
                <RowTrailing
                  line={line}
                  align={trailingAlign}
                  width={trailingWidth}
                  limit={trailingLimit}
                  slot={trailing}
                />
              )}
              <YStack flexShrink={component.base.none} alignSelf="center">
                {end}
              </YStack>
            </XStack>
          ) : (
            title
          )}
          {trailingLimit === 0 && (
            <YStack alignSelf="flex-start" maxWidth="100%" marginTop={space.xs}>
              {trailing}
            </YStack>
          )}
        </YStack>
        {!end && trailingLimit !== 0 && (
          <RowTrailing
            line={line}
            align={trailingAlign}
            width={trailingWidth}
            limit={trailingLimit}
            slot={trailing}
          />
        )}
      </RowGroupLead.Provider>
    </RowLabelContext.Provider>
  );
}

function RowLeading({
  leading,
  leadingAlign,
  leadingWidth,
  line,
}: Pick<RowProps, "leading" | "leadingAlign" | "leadingWidth"> & { line: number }) {
  return (
    <Edge
      {...(leadingAlign === "row"
        ? { alignSelf: "center" as const }
        : leadingAlign === "start"
          ? { minHeight: line }
          : { height: line })}
      {...(leadingWidth === "avatar" ? { width: size.avatar.md } : {})}
    >
      {leading}
    </Edge>
  );
}

function RowTrailing({
  line,
  align,
  width,
  limit,
  slot,
}: {
  line: number;
  align?: RowProps["trailingAlign"];
  width?: RowProps["trailingWidth"];
  limit?: number | undefined;
  slot?: ReactNode;
}) {
  if (!slot) return null;
  if (align === "row" && width) {
    return (
      <YStack alignSelf="center" alignItems="flex-end" maxWidth={limit ?? component.base.rowAccessoryWidth}>
        {slot}
      </YStack>
    );
  }
  return (
    <Edge height={line} alignSelf={align === "row" ? "center" : "flex-start"}>
      <XStack alignItems="center">{slot}</XStack>
    </Edge>
  );
}

type KitRowProps = Omit<RowProps, "addressed" | "rowTone" | "tone"> & {
  item?: string;
  tone?: RowProps["rowTone"];
  outcome?: RowOutcomeProps;
};

export function KitRow({ item, tone, outcome, ...props }: KitRowProps) {
  const context = usePartContext();
  if (!item) return <Row addressed={props.part !== undefined} rowTone={tone} {...props} />;
  const row = <Row role="group" rowTone={tone} {...props} />;
  return (
    <PartContext.Provider value={{ ...context, item }}>
      {outcome ? <RowOutcome {...outcome}>{row}</RowOutcome> : row}
    </PartContext.Provider>
  );
}
