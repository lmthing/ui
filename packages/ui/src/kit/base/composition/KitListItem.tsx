import { XStack, YStack } from "tamagui";
import { useKit, useWords } from "../../provider";
import { usePartContext } from "../../part";
import { useControlValue } from "../../interact";
import {
  space,
  type AxisValue,
  type IconName,
  type ThemeDensity,
  type SurfaceFinish,
} from "../../../catalog";
import { KitContent, KitIcon, KitText, type TextTone } from "../text";
import { KitPhoto } from "../media";
import { KitRank } from "../data";
import { KitRow } from "../surface";
import { KitCheck, KitTrail, type TrailKind } from "../helpers";
import { KitLayoutText } from "../layout";

export type ListItemRow = {
  id: string;
  title: string;
  meta?: string | undefined;
  fact?: string | undefined;
  badge?: string | undefined;
  icon?: IconName | undefined;
  photo?: string | undefined;
  trail?: TrailKind | undefined;
  value?: string | undefined;
  goto?: string | undefined;
  body?: string | undefined;
  me?: boolean | undefined;
  done?: boolean | undefined;
};
type ItemProps = {
  row: ListItemRow;
  style: "plain" | "inset" | "cards" | "shelf" | "expand" | "ranked";
  index: number;
  density?: ThemeDensity | undefined;
  detail?: AxisValue<"detail"> | undefined;
  lead?: AxisValue<"lead"> | undefined;
  trail?: TrailKind | undefined;
  tone?: AxisValue<"tone"> | undefined;
  mark?: AxisValue<"mark"> | undefined;
  surface?: SurfaceFinish | undefined;
  record?: boolean;
};
function titleTone({ row, tone, mark }: ItemProps): TextTone {
  if (row.me || mark === "new") return "accent";
  if (mark === "muted") return "muted";
  return !row.badge && tone && tone !== "neutral" ? tone : "text";
}

function ItemText(props: ItemProps) {
  const { row, density, detail } = props;
  return (
    <>
      <KitLayoutText
        line={{
          text: row.title,
          tone: titleTone(props),
          part: "title",
        }}
        density={density}
      />
      {detail !== "brief" &&
        (["meta", "fact"] as const).map((part) => (
          <KitLayoutText
            key={part}
            line={{
              text: row[part],
              role: "caption",
              part,
              tone: "muted",
            }}
            density={density}
          />
        ))}
      {itemBadge(props)}
    </>
  );
}

function RecordText(props: ItemProps) {
  const { row, density, detail } = props;
  const { metaSeparator } = useWords().words.listLabels;
  return (
    <>
      <KitText role="heading" part="title" tone={titleTone(props)} density={density} breakLongWords>
        {row.title}
      </KitText>
      {detail !== "brief" && (row.meta || row.fact) && (
        <XStack flexWrap="wrap" alignItems="baseline" columnGap={space.xs}>
          {row.meta && (
            <KitText role="caption" part="meta" tone="muted" density={density} breakLongWords>
              {row.meta}
            </KitText>
          )}
          {row.fact && (
            <XStack maxWidth="100%" alignItems="baseline" gap={space.xs}>
              {row.meta && (
                <KitText role="caption" part={null} tone="muted" density={density}>
                  {metaSeparator.trim()}
                </KitText>
              )}
              <YStack flexShrink={1}>
                <KitText role="caption" part="fact" tone="muted" density={density} breakLongWords>
                  {row.fact}
                </KitText>
              </YStack>
            </XStack>
          )}
        </XStack>
      )}
    </>
  );
}

function itemBadge({ row, tone, density, record, style }: ItemProps) {
  return row.badge ? (
    <KitTrail
      kind="badge"
      inline={record && style !== "shelf" ? "end" : true}
      value={row.badge}
      part="badge"
      tone={tone === "neutral" ? "text" : tone}
      density={density}
    />
  ) : null;
}
function ShelfItem(props: ItemProps) {
  const { row, density, lead, mark, surface, tone } = props;
  const leading = lead === undefined ? undefined : itemLead(props);
  const cover = lead === undefined ? row.photo : undefined;
  const trailing = itemTrail(props);
  return (
    <KitRow
      item={row.id}
      label={row.title}
      goto={row.goto}
      tone={tone === "warn" && !row.badge ? tone : undefined}
      inset="none"
      leadingAlign={row.photo && (lead === "thumb" || lead === "avatar") ? "row" : "line"}
      trailing={cover ? undefined : trailing}
      {...{ density, mark, surface, leading }}
    >
      <KitContent lineRole="body" density={density}>
        {cover && <KitPhoto photo={cover} shape="wide" part="icon" label={row.title} />}
        {cover && trailing ? (
          <KitRow label={row.title} density={density} inline trailing={trailing}>
            <ItemText {...props} />
          </KitRow>
        ) : (
          <ItemText {...props} />
        )}
      </KitContent>
    </KitRow>
  );
}
function itemLead({ row, style, index, lead, density, record }: ItemProps) {
  if (lead === "none") return null;
  if (lead === "number") return <KitRank place={index + 1} part="rank" density={density} />;
  if (lead === "check")
    return row.done === undefined ? null : (
      <KitCheck done={row.done} readonly label={row.title} part="icon" />
    );
  if (lead === "icon") return row.icon ? <KitIcon name={row.icon} part="icon" /> : null;
  if (record && lead === "thumb" && row.icon && !row.photo) return <KitIcon name={row.icon} part="icon" />;
  if (lead === "thumb" || lead === "avatar") {
    return (
      row.photo && <KitPhoto photo={row.photo} shape={lead === "avatar" ? "round" : "thumb"} part="icon" />
    );
  }
  if (style === "ranked") return <KitRank place={index + 1} density={density} />;
  if (row.photo) return <KitPhoto photo={row.photo} part="icon" />;
  return <KitIcon name={row.icon} part="icon" />;
}

/** A compact record thumbnail or an identity monogram when the host has no image. */
export function KitRecordLead({ title, photo }: Pick<ListItemRow, "title" | "photo">) {
  return <KitPhoto photo={photo} monogram={title} part="icon" decorative />;
}
function itemTrail({ row, style, trail, density, tone }: ItemProps) {
  if (trail === undefined && (style === "expand" || style === "shelf")) return null;
  const kind =
    style === "ranked" && trail === undefined
      ? row.value
        ? "value"
        : "none"
      : (row.trail ?? trail ?? "none");
  if (kind === "none" || (kind === "chevron" && (style === "expand" || !row.goto))) return null;
  if ((kind === "badge" || kind === "value") && !row.value) return null;
  return (
    <KitTrail
      kind={kind}
      value={row.value}
      part="trail"
      density={density}
      tone={kind === "badge" && tone !== "neutral" ? tone : undefined}
      compactChevron={!!row.badge}
    />
  );
}

/** A shelf, expandable or ranked row, retaining the same addresses and live controls. */
export function KitListItem(props: ItemProps) {
  const { row, style, density, lead, mark, surface, record, tone } = props;
  const kit = useKit();
  const context = usePartContext();
  const open = useControlValue(`${context.screen}/${context.component}/${row.id}`, !kit.controller);
  if (style === "shelf") return <ShelfItem {...props} />;
  const expand = style === "expand";
  const recordRail = record && (lead === "icon" || lead === "thumb");
  const recordLead = recordRail && (row.photo || !row.icon);
  const photoLead = row.photo && (lead === undefined || lead === "thumb" || lead === "avatar");
  const trail = itemTrail(props);
  const badge = record ? itemBadge(props) : null;
  const chevron = (row.trail ?? props.trail) === "chevron";
  const trailing =
    badge && trail ? (
      chevron ? (
        <XStack alignItems="center" gap={space.xs} maxWidth="100%">
          {badge}
          {trail}
        </XStack>
      ) : (
        <YStack alignItems="flex-end" gap={space.xs}>
          {badge}
          {trail}
        </YStack>
      )
    ) : (
      (badge ?? trail)
    );
  return (
    <KitRow
      leadingAlign={record || photoLead ? "row" : "line"}
      leadingWidth={recordRail ? "avatar" : undefined}
      item={row.id}
      label={row.title}
      goto={expand ? undefined : row.goto}
      tone={tone === "warn" && !row.badge ? tone : undefined}
      {...(expand ? { role: "button" as const, expanded: open } : {})}
      leading={recordLead ? <KitRecordLead title={row.title} photo={row.photo} /> : itemLead(props)}
      trailing={trailing}
      {...(record
        ? ({ centerContent: true, trailingAlign: "row", trailingWidth: "accessory" } as const)
        : {})}
      {...{ density, mark, surface }}
    >
      {record ? <RecordText {...props} /> : <ItemText {...props} />}
      {expand && open && row.body && (
        <KitText role="body" density={density} tone="muted" part="body">
          {row.body}
        </KitText>
      )}
    </KitRow>
  );
}
