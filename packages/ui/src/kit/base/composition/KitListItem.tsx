import { XStack, YStack } from "tamagui";
import { useKit } from "../../provider";
import { usePartContext } from "../../part";
import { useControlValue } from "../../interact";
import {
  space,
  size,
  type AxisValue,
  type IconName,
  type PhotoInput,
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
  photo?: PhotoInput | undefined;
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
  /** Keep status pills on one end rail when only some rows link. */
  reserveChevron?: boolean;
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
  return (
    <>
      <KitText role="heading" part="title" tone={titleTone(props)} density={density} breakLongWords>
        {row.title}
      </KitText>
      {detail !== "brief" && (row.meta || row.fact) && (
        <XStack flexWrap="wrap" alignItems="baseline" columnGap={space.sm}>
          {(["meta", "fact"] as const).map((part) => (
            <KitLayoutText
              key={part}
              line={{ text: row[part], role: "caption", part, tone: "muted", breakLongWords: true }}
              density={density}
            />
          ))}
        </XStack>
      )}
    </>
  );
}

type AccessoryProps = Pick<ItemProps, "row" | "tone" | "density" | "trail" | "style" | "reserveChevron"> & {
  pending?: boolean;
};

function itemBadge({ row, tone, density, pending }: Omit<AccessoryProps, "style">, end = false) {
  return row.badge ? (
    <KitTrail
      kind="badge"
      inline={end ? "end" : true}
      value={row.badge}
      part={pending ? null : "badge"}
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
  if (record && lead === "thumb" && row.icon && !row.photo)
    return <KitRecordLead title={row.title} />;
  if (lead === "avatar")
    return <KitPhoto photo={row.photo} shape="round" monogram={row.title} part="icon" decorative />;
  if (lead === "thumb")
    return row.photo && <KitPhoto photo={row.photo} monogram={row.title} part="icon" decorative />;
  if (style === "ranked") return <KitRank place={index + 1} density={density} />;
  if (row.photo) return <KitPhoto photo={row.photo} part="icon" />;
  return <KitIcon name={row.icon} part="icon" />;
}

/** A compact record thumbnail or an identity monogram when the host has no image. */
export function KitRecordLead({ title, photo }: Pick<ListItemRow, "title" | "photo">) {
  return <KitPhoto photo={photo} monogram={title} part="icon" decorative={typeof photo !== "object"} />;
}
function itemTrail({ row, style, trail, density, tone, pending }: AccessoryProps, end = false) {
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
      part={pending ? null : "trail"}
      density={density}
      inline={end && kind === "badge" ? "end" : undefined}
      tone={kind === "badge" && tone !== "neutral" ? tone : undefined}
      compactChevron={end}
    />
  );
}

/** Filled and loading records keep exactly the same arrangement and wrapping of accessories. */
export function recordAccessory(props: AccessoryProps) {
  const kind = props.row.trail ?? props.trail;
  const reserveChevron = props.reserveChevron && (kind === "none" || kind === "chevron");
  const trail =
    itemTrail(props, true) ?? (reserveChevron ? <YStack width={size.icon.sm} aria-hidden /> : null);
  const badge = itemBadge(props, true);
  if (!badge || !trail) return badge ?? trail;
  return reserveChevron || kind === "chevron" ? (
    <XStack alignItems="center" gap={space.xs} maxWidth="100%">
      {badge}
      {trail}
    </XStack>
  ) : (
    <YStack alignItems="flex-end" gap={space.xs}>
      {badge}
      {trail}
    </YStack>
  );
}

/** A shelf, expandable or ranked row, retaining the same addresses and live controls. */
export function KitListItem(props: ItemProps) {
  const { row, style, density, lead, mark, surface, record, tone, trail } = props;
  const kind = row.trail ?? trail;
  const statusLabel =
    row.badge && (kind === "none" || kind === "chevron" || !row.value)
      ? row.badge
      : !row.badge && kind === "badge"
        ? row.value
        : undefined;
  const statusWarning = tone === "warn" && Boolean(statusLabel);
  const kit = useKit();
  const context = usePartContext();
  const open = useControlValue(`${context.screen}/${context.component}/${row.id}`, !kit.controller);
  if (style === "shelf") return <ShelfItem {...props} />;
  const expand = style === "expand";
  const recordRail = record && (lead === "icon" || lead === "thumb");
  const centerRail = record && lead !== "number";
  const recordLead = recordRail && (row.photo || !row.icon);
  const photoLead = row.photo && (lead === undefined || lead === "thumb" || lead === "avatar");
  const separateChevron = record && kind === "chevron" && !!row.goto && !expand;
  const reserveChevron =
    record && props.reserveChevron && !expand && !separateChevron && (kind === "none" || kind === "chevron");
  const trailing =
    separateChevron || reserveChevron
      ? itemBadge(props, true)
      : record
        ? recordAccessory(props)
        : itemTrail(props);
  return (
    <KitRow
      leadingAlign={centerRail || photoLead ? "row" : "line"}
      leadingWidth={recordRail ? "avatar" : undefined}
      item={row.id}
      label={row.title}
      goto={expand ? undefined : row.goto}
      tone={tone === "warn" && !row.badge ? tone : undefined}
      {...(expand ? { role: "button" as const, expanded: open } : {})}
      leading={recordLead ? <KitRecordLead title={row.title} photo={row.photo} /> : itemLead(props)}
      trailing={trailing}
      end={
        separateChevron ? (
          itemTrail(props, true)
        ) : reserveChevron ? (
          <YStack width={size.icon.sm} aria-hidden />
        ) : undefined
      }
      {...(centerRail || (record && statusLabel)
        ? ({
            centerContent: centerRail,
            trailingAlign: "row",
            trailingWidth: "accessory",
            statusLabel,
            statusWarning,
          } as const)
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
