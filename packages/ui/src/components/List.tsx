import { z } from "zod";
import * as c from "../catalog";
import * as kit from "../kit";
import { prompt } from "../entry/prompt-List.generated";
const trails = ["chevron", "none", "value", "badge", "toggle", "check"] as const;
const trailPart = { adds: ["trail"] } as const;
// prettier-ignore
export const meta = {
  id: "List", group: "content", status: "ready",
  purpose: prompt.purpose,
  pick: prompt.pick,
  writeHints: prompt.writeHints,
  region: "body", weight: 2, tier: "phone",
  realPath: "A query over one thing in the on-device database.",
  variants: {
    detail: ["full", "brief"], aspect: ["wide", "square", "tall"], arrange: ["rows", "grid"],
    group: ["none", "sections"], overflow: ["all", "peek"],
    lead: ["icon", "none", "thumb", "number"], trail: trails,
  },
  parts: ["root", "more", "more_label", "count", "results"],
  items: {
    key: "rows",
    parts: ["root", "title", "meta", "fact", "icon", "trail", "body", "rank", "badge", "unread", "pinned"],
    variants: { trail: trails, tone: ["neutral", "good", "warn", "bad"], mark: ["none", "highlight", "muted", "new"] },
  },
  variantParts: {
    "detail.brief": { hides: ["meta", "fact"] }, "overflow.peek": { adds: ["more", "more_label", "count"] },
    "lead.none": { hides: ["icon"] }, "lead.number": { hides: ["icon"], adds: ["rank"] },
    "trail.none": { hides: ["trail"] }, "trail.chevron": trailPart, "trail.value": trailPart,
    "trail.badge": trailPart, "trail.toggle": trailPart, "trail.check": trailPart,
  },
  states: ["filled", "empty", "loading"], read: (input, state, lang, _data, _currency, live): string[] => {
    const { rows, overflow } = input as { rows: Parameters<typeof c.listDetailLines>[0]; overflow?: string };
    return state === "filled" ? c.listDetailLines(overflow === "peek" && live?.("more") !== true ? rows.slice(0, c.peekLimit) : rows, lang) : [];
  },
  actions: { parts: { more: ["toggle"] }, items: { root: ["press", "toggle"], trail: ["toggle"] },
    when: { trail: { trail: "toggle" }, "root.press": { root: "press" }, "root.toggle": { root: "toggle" } } },
} as const satisfies c.Meta;
// prettier-ignore
const rowProps = z.strictObject({
  title: c.text(28), meta: c.text(36).optional(), fact: c.text(36).optional(),
  icon: c.icon.optional(),
  photo: c.photoOrImage(["plant", "pet", "product", "dish", "item", "place", "avatar"]).optional(),
  ...c.itemVariantProps(meta.items.variants, { inheritTrail: true }),
  value: c.text(10).optional(), goto: c.screenId.optional(), body: c.text(200).optional(),
  me: z.boolean().optional(), section: c.text(24).optional(), category: c.text(24).meta({ read: false }).optional(),
  progress: z.number().min(0).max(1).optional(), badge: c.text(40).optional(),
  unread: z.boolean().optional(), pinned: z.boolean().optional(),
});
// prettier-ignore
export const props = z.strictObject({
  ...c.variantProps(meta.variants), style: z.enum(["cards", "shelf", "expand"]).optional(),
  // How the host draws this list's page buttons when it pages (c.pageButton); the rows draw the same either way.
  paging: z.enum(c.listPaging).optional(),
  rows: z.array(rowProps).min(1).max(6),
}).refine(({ style, group, rows }) =>
  (style !== "shelf" || (rows.length >= 2 && rows.every((row) => row.photo))) &&
  (style !== "expand" || rows.every((row) => row.body)) &&
  ((style === "shelf" && !rows.some((row) => row.body)) || rows.every((row) => row.progress === undefined)) &&
  (group !== "sections" || rows.every((row) => row.section)) &&
  rows.filter((row) => row.me).length <= 1,
  { path: ["rows"], message: "Shelf needs two photo rows and alone allows progress; expand needs bodies, sections need labels, at most one me" },
).overwrite((value) => {
  const { rows, group, detail, lead, trail, overflow } = value;
  const style = rows.some((row) => row.body) ? "expand" : value.style;
  const quiet = style === "expand" || style === "shelf";
  return {
    ...value, style, more: overflow === "peek" && rows.length > c.peekLimit ? "peek" : undefined,
    rows: rows.map((row) => ({
      ...(row.unread !== undefined || row.pinned !== undefined ? { on: row.me === true } : {}),
      ...row, trail: row.trail ?? (quiet && trail === "chevron" ? "none" : trail),
      root: style === "expand" ? "toggle" : row.goto ? "press" : undefined,
      ...(detail === "brief" ? { meta: undefined, fact: undefined } : {}),
      ...(group !== "sections" ? { section: undefined } : {}),
      ...(lead === "number" || lead === "none" ? { icon: undefined, photo: undefined } : {}),
    })),
  };
});
export function fallback({ cast, lang }: c.FallbackInput): z.input<typeof props> {
  const thing = c.thingOf(cast);
  const rows = c.itemsOf(cast, 3).flatMap((item) => {
    const title = c.titleOf(item, 28, thing),
      meta = c.detailOf(item, 36, thing);
    return title ? [{ title, ...(meta ? { meta } : {}) }] : [];
  });
  return { rows: rows.length ? rows : [0, 1, 2].map((i) => ({ title: c.placeholderTitle(i, lang) })) };
}
export const examples = [
  {
    trail: "toggle",
    rows: [
      { title: "Fern", meta: "Bathroom · water today", icon: "leaf", goto: "fern" },
      {
        title: "Monstera",
        meta: "Living room · in two days",
        icon: "leaf",
        trail: "chevron",
        goto: "monstera",
      },
      { title: "Basil", meta: "Kitchen · freshly watered", icon: "drop", trail: "check", goto: "basil" },
    ],
  },
  {
    trail: "badge",
    rows: [
      { title: "Park walk", value: "£18", icon: "dog" },
      { title: "River walk", value: "£16", icon: "dog", trail: "value" },
    ],
  },
  {
    trail: "value",
    rows: [
      { title: "Park walk", value: "£18", icon: "dog" },
      { title: "River walk", value: "£16", icon: "dog", trail: "badge" },
    ],
  },
  {
    style: "shelf",
    rows: [
      { title: "Fern", meta: "Bathroom", photo: "lib:fern", goto: "fern" },
      { title: "Basil", meta: "Kitchen", photo: "lib:basil" },
    ],
  },
  {
    style: "expand",
    rows: [
      { title: "How often do I water?", body: "Weekly, less in winter.", icon: "chevron_right" },
      { title: "Can walks move?", body: "Yes, up to 2 hours before.", icon: "chevron_right" },
    ],
  },
  {
    lead: "number",
    rows: [
      { title: "Anna", value: "412", trail: "value" },
      { title: "Ben", value: "380", trail: "value" },
      { title: "You", value: "351", trail: "value", me: true },
    ],
  },
  {
    group: "sections",
    rows: [
      { title: "Fern", section: "Indoors", meta: "Bathroom", icon: "leaf", trail: "none" },
      { title: "Basil", section: "Outdoors", meta: "Balcony", icon: "drop", goto: "basil" },
    ],
  },
  {
    overflow: "peek",
    rows: [
      { title: "Clover", meta: "Morning park walk", icon: "dog", mark: "highlight", goto: "clover" },
      { title: "Pip", meta: "River walk", icon: "dog", trail: "none" },
      { title: "Scout", meta: "Evening walk", icon: "dog", goto: "scout" },
    ],
  },
  {
    lead: "thumb",
    rows: [
      { title: "Fern", meta: "Soft light", icon: "leaf", photo: "lib:fern" },
      { title: "Basil", meta: "Full sun", icon: "leaf", photo: "lib:basil" },
    ],
  },
  {
    style: "shelf",
    aspect: "tall",
    rows: [
      { title: "Fern guide", photo: "lib:fern_shelf", progress: 0.5, badge: "In progress" },
      { title: "Basil guide", photo: "lib:window_pots", progress: 0, badge: "New" },
    ],
  },
  {
    style: "shelf",
    aspect: "square",
    rows: [
      { title: "Fern", photo: "lib:fern" },
      { title: "Basil", photo: "lib:basil" },
    ],
  },
  {
    arrange: "grid",
    rows: [
      { title: "Park walks", icon: "dog", pinned: true, goto: "walks" },
      { title: "Reminders", icon: "clock", unread: true, goto: "reminders" },
    ],
  },
  { style: "cards", rows: c.sampleWalkRows },
  { rows: c.samplePlantRows },
  { rows: [{ title: "Walk reminder", icon: "clock", trail: "toggle" }] },
  {
    rows: [
      {
        title: "Fern",
        photo: "lib:fern",
        meta: "Bathroom",
        fact: "Last watered Monday",
        badge: "Due today",
        tone: "warn",
        goto: "fern",
      },
      { title: "Monstera", photo: "lib:monstera", meta: "Living room", badge: "Watered", tone: "good" },
      { title: "Basil", photo: "lib:basil", meta: "Kitchen windowsill", goto: "basil" },
    ],
  },
  {
    rows: [
      {
        title: "Oak dining chair",
        meta: "Avery Morgan",
        fact: "Pickup after 4 pm",
        badge: "Ready for pickup",
        tone: "good",
        goto: "chair",
      },
      {
        title: "Walnut writing desk",
        meta: "Reese Lin",
        fact: "Hardware ordered on Tuesday",
        badge: "Waiting for parts",
        tone: "warn",
      },
      { title: "Floor lamp", meta: "Sam Patel", icon: "clock", badge: "Due Friday", goto: "lamp" },
    ],
  },
  {
    rows: [
      {
        title: "WHEN WE BUILD WITH HARD WOOD",
        meta: "Second edition, reference copy",
        fact: "West reading room · upper shelf",
        badge: "Available after Thursday",
        goto: "guide",
      },
      {
        title: "A history of city gardens",
        meta: "First edition with a fold-out map",
        fact: "North storeroom · shelf 12",
        badge: "Waiting for conservation",
      },
    ],
  },
  {
    trail: "badge",
    rows: [
      { title: "Morning walk", meta: "Tue, Dec 1", badge: "Requested" },
      { title: "Lunch walk", meta: "Wed, Dec 2", badge: "Requested", trail: "none" },
      { title: "Evening walk", meta: "Thu, Dec 3", badge: "Confirmed", value: "30 min" },
    ],
  },
  {
    style: "shelf",
    rows: [
      {
        title: "Fern field guide",
        meta: "Houseplants · 28 plates",
        photo: "lib:fern_shelf",
        goto: "guide",
        trail: "chevron",
      },
      { title: "Windowsill plants", photo: "lib:window_pots", badge: "On loan", tone: "warn" },
    ],
  },
  {
    rows: [
      {
        title: "Morning appointment",
        badge: "Arrival confirmed · queue updated",
        tone: "good",
        goto: "arrival",
      },
      { title: "Afternoon appointment", badge: "Awaiting arrival", tone: "warn", goto: "arrival" },
    ],
  },
  {
    rows: [
      {
        title: "Swiss cheese plant",
        meta: "East window",
        badge: "Water today",
        photo: { kind: "plant", subject: "potted swiss cheese monstera" },
        goto: "monstera",
      },
      {
        title: "Bird’s nest fern",
        meta: "Bathroom shelf",
        photo: { kind: "plant", subject: "potted bird’s nest fern" },
        goto: "fern",
      },
      {
        title: "Spotted aloe",
        meta: "South sill",
        photo: { kind: "plant", subject: "potted spotted aloe vera" },
        goto: "aloe",
      },
    ],
  },
  {
    rows: [
      {
        title: "Morgan Lee",
        meta: "Maximum number of preorders: 25",
        badge: "Ready for pickup",
        tone: "good",
        goto: "preorder",
      },
      {
        title: "Afternoon pickup",
        meta: "Collect from the side entrance",
        badge: "Awaiting confirmation",
        tone: "warn",
      },
    ],
  },
  {
    paging: "arrows",
    rows: [
      { title: "Sunrise vinyasa", meta: "Monday · 07:00" },
      { title: "Gentle hatha", meta: "Monday · 12:30" },
    ],
  },
] satisfies z.input<typeof props>[];
const { choose, write, read } = c.probesFor("List");
export const probes = [
  choose("Show my plants and let me tap one"),
  choose("Show the room and water interval of one plant", "KeyValue"),
  write("Three plants with their rooms and water due today"),
  {
    ...write(
      "Show two plant rows in this order: Fern with a generated image of a potted fern, then Basil using the supplied photo lib:basil. Keep the ordinary row layout.",
    ),
    fields: {
      "rows.0.photo.kind": "plant",
      "rows.0.photo.subject": "potted fern",
      "rows.1.photo": "lib:basil",
    },
  },
  {
    ...write(
      "List this record: Fern. Use Bathroom as its first fact, Indirect light as its second fact, and Due today as its status badge.",
    ),
    fields: { "rows.0.meta": "Bathroom", "rows.0.fact": "Indirect light", "rows.0.badge": "Due today" },
  },
  write("A sideways row of three plant photo cards to swipe through: Fern, Monstera and Basil"),
  {
    ...write(
      "Show Fern guide and Basil guide on a photo shelf. Give every cover a tall crop, taller than it is wide. Fern guide has 50% progress and the badge In progress. Do not change other settings.",
    ),
    variant: { axis: "aspect", value: "tall" },
  },
  {
    ...write(
      "Put Park walks and Reminders in a two-column grid of quick cards. Park walks is pinned. Reminders is unread.",
    ),
    variant: { axis: "arrange", value: "grid" },
  },
  write("Two questions: how often do I water, and can walks move? Tap each question to open its answer."),
  write("A leaderboard of the three highest scores, Anna 412, Ben 380 and me on 351, ranked in order"),
  {
    ...write(
      "List all four names in this order: Fern, Monstera, Basil, Aloe. Names only, no icons or links. Keep all four in the data, but preview two with See all below.",
    ),
    variant: { axis: "overflow", value: "peek", itemTitles: ["Fern", "Monstera", "Basil", "Aloe"] },
  },
  {
    ...write(
      "List two classes in this order: Sunrise vinyasa on Monday at 07:00, then Gentle hatha on Monday at 12:30. Show arrows on the previous and next page buttons.",
    ),
    expectProps: { paging: "arrows" },
  },
  read("Mark Fern as watered", { address: "l1/r1/trail", action: "toggle" }),
] satisfies c.Probe[];
type ListProps = c.Props<typeof props, typeof meta>;

type ListRow = ListProps["rows"][number];

function CardDetails({ row, aspect, density, lead, index, grid }: CardDetailProps) {
  const {
    lang,
    words: { listLabels },
  } = kit.useWords();
  const mark = row.unread && row.mark === "none" ? "new" : row.mark;
  const chevron = row.trail === "chevron" && row.goto;
  const trail = chevron ? <kit.KitIcon name="chevron_right" part="trail" scale="sm" /> : undefined;
  const { badge, unread, pinned, progress } = CardExtras(row, listLabels, lang);
  const leading = <CardLeading {...{ row, aspect, lead, index, density }} {...(grid && { grid })} />;
  const title = (
    <kit.KitText role="body" part="title" density={density} tone={cardTitleTone(row, mark)} breakLongWords>
      {row.title}
    </kit.KitText>
  );
  return (
    <kit.KitRow
      item={row.id}
      label={row.title}
      goto={row.goto}
      density={density}
      mark={mark}
      surface={grid}
      leading={leading}
      trailing={grid ? trail : undefined}
      leadingAlign={lead === "thumb" || (grid && (row.photo || !row.icon)) ? "row" : "line"}
      inset={grid ? "md" : "none"}
    >
      <kit.KitContent density={density} lineRole="body">
        {!grid && !lead && row.photo && (
          <kit.KitPhoto photo={row.photo} aspect={aspect} part="icon" label={row.title} />
        )}
        {!grid && trail ? (
          <kit.KitRow part={null} label={row.title} density={density} inline fitContent trailing={trail}>
            {title}
          </kit.KitRow>
        ) : (
          title
        )}
        {(["meta", "fact"] as const).map((part) => (
          <kit.KitLayoutText
            key={part}
            line={{ text: row[part], role: "caption", tone: "muted", part, breakLongWords: true }}
            density={density}
          />
        ))}
        <CardTrail {...{ row, density }} />
        {badge}
        {unread}
        {pinned}
        {progress}
      </kit.KitContent>
    </kit.KitRow>
  );
}

function CardLeading({ row, lead, index, density, grid }: CardDetailProps) {
  if (lead === "number") return <kit.KitRank place={index + 1} part="rank" density={density} />;
  if (grid && (lead === "icon" || lead === "thumb"))
    return row.photo || !row.icon ? (
      <kit.KitRecordLead title={row.title} photo={row.photo} />
    ) : (
      <kit.KitIcon name={row.icon} part="icon" />
    );
  if (lead === "thumb" && row.photo) return <kit.KitPhoto photo={row.photo} part="icon" />;
}

function CardTrail({ row, density }: { row: ListRow; density: c.ThemeDensity }) {
  if (row.trail === "none" || row.trail === "chevron") return null;
  return (
    <kit.KitTrail
      kind={row.trail ?? "none"}
      value={row.value}
      part="trail"
      density={density}
      tone={row.trail === "badge" && row.tone !== "neutral" ? row.tone : undefined}
    />
  );
}

function ListRow(row: ListRow, index: number, layout: ListRowLayout) {
  const { style, density, lead, trail, aspect, pending, grid, enhancedShelf, unread, pinned } = layout;
  if (pending) return <PendingRow key={row.id} row={row} layout={layout} />;
  const finish = {
    density,
    tone: row.tone,
    mark: row.unread && row.mark === "none" ? ("new" as const) : row.mark,
    surface: style === "cards" ? ("card" as const) : undefined,
  };
  const leading = lead === "icon" && style === "shelf" ? undefined : lead;
  if (enhancedShelf || grid)
    return (
      <CardDetails
        key={row.id}
        {...{ row, aspect, density, index }}
        lead={leading}
        {...(grid ? { grid: "card" } : {})}
      />
    );
  const item = (
    <kit.KitListItem
      key={row.id}
      {...{ row, index, trail }}
      {...finish}
      lead={leading}
      style={style ?? "inset"}
      record
      reserveChevron={layout.reserveChevron}
    />
  );
  return row.unread || row.pinned ? (
    <kit.KitContent key={row.id}>
      {item}
      <kit.KitContent inset="md">
        <kit.KitRow item={row.id} part={null} label={row.title} inline>
          {row.unread && <kit.KitTrail kind="badge" part="unread" value={unread} />}
          {row.pinned && <kit.KitTrail kind="badge" part="pinned" value={pinned} tone="muted" />}
        </kit.KitRow>
      </kit.KitContent>
    </kit.KitContent>
  ) : (
    item
  );
}

function PendingRow({ row, layout }: { row: ListRow; layout: ListRowLayout }) {
  const { style, density, lead, aspect } = layout;
  const item = skeletonRow(row, lead);
  return style === "shelf" ? (
    <kit.KitSkeleton
      key={row.id}
      shape="media"
      inset="none"
      aspect={lead === "icon" ? aspect : "none"}
      density={density}
      lines={item.lines}
    />
  ) : (
    <kit.KitSkeleton key={row.id} items={[item]} density={density} />
  );
}

function cardTitleTone(row: ListRow, mark: ListRow["mark"]) {
  if (row.me || mark === "new") return "accent";
  if (mark === "muted") return "muted";
  return row.badge || row.tone === "neutral" ? "text" : row.tone;
}

type CardDetailProps = Pick<ListProps, "aspect"> & {
  density: c.ThemeDensity;
  row: ListRow;
  lead: ListProps["lead"] | undefined;
  index: number;
  grid?: c.SurfaceFinish;
};

function CardExtras(row: ListRow, listLabels: c.Words["listLabels"], lang?: string) {
  return {
    badge: row.badge && (
      <kit.KitTrail
        kind="badge"
        inline
        value={row.badge}
        part="badge"
        tone={row.tone === "neutral" ? "text" : row.tone}
      />
    ),
    unread: row.unread && (
      <kit.KitText role="caption" tone="accent" part="unread">
        {listLabels.unread}
      </kit.KitText>
    ),
    pinned: row.pinned && (
      <kit.KitText role="caption" tone="muted" part="pinned">
        {listLabels.pinned}
      </kit.KitText>
    ),
    progress: row.progress !== undefined && (
      <kit.KitMeter
        label={listLabels.progress}
        amount={c.percentLine(row.progress, 1, lang)}
        ratio={row.progress}
        slim
        addressed={false}
      />
    ),
  };
}

function skeletonRow(row: ListRow, lead: ListProps["lead"], record = false) {
  const media = (lead === "icon" || lead === "thumb") && (row.photo || !row.icon);
  const details = [row.meta, row.fact].filter((text): text is string => Boolean(text));
  const supporting = record && details.length ? [details.join(" ")] : details;
  return {
    ...row,
    photo: media ? (row.photo ?? row.title) : undefined,
    lead: lead === "none" ? ("none" as const) : ("box" as const),
    trail: row.trail === "chevron" && !row.goto ? undefined : row.trail,
    lines: [
      { text: row.title, role: record ? ("heading" as const) : ("body" as const) },
      ...supporting.map((text) => ({ text, role: "caption" as const })),
      ...(!record && row.badge ? [{ text: row.badge, role: "label" as const }] : []),
    ],
  };
}

type ListRowLayout = Pick<ListProps, "style" | "lead" | "trail" | "aspect"> & {
  reserveChevron: boolean;
  density: c.ThemeDensity;
  pending: boolean | undefined;
  grid: boolean;
  enhancedShelf: boolean;
  unread: string;
  pinned: string;
};

const isListGrid = ({ arrange, style }: Pick<ListProps, "arrange" | "style">) =>
  arrange === "grid" && style !== "shelf" && style !== "expand";

function ListRows(input: ListProps & { enhancedShelf: boolean; pending?: boolean }) {
  const { rows, style, group, lead, trail, aspect, pending, enhancedShelf } = input;
  const density = kit.useKit().density;
  const { unread, pinned } = kit.useWords().words.listLabels;
  const grid = isListGrid(input);
  const layout = style === "shelf" ? (rows.length <= 2 ? "grid" : "strip") : grid ? "grid" : "rows";
  const listRowGap = style === "cards" ? "cards" : undefined;
  // An extension at the row point (trial parts T6) draws each row from its contract's props.
  const Row = kit.usePoint("row");
  const children = rows.map((row, index) =>
    Row && !pending ? (
      <Row key={row.id} {...rowPoint(row)} />
    ) : (
      ListRow(row, index, {
        style,
        density,
        lead,
        trail,
        aspect,
        pending,
        grid,
        enhancedShelf,
        reserveChevron: style !== "expand" && rows.some((entry) => entry.goto && entry.trail === "chevron"),
        unread,
        pinned,
      })
    ),
  );
  const groups: { id: string; heading: string; children: typeof children }[] = [];
  if (group === "sections" && !pending)
    rows.forEach(({ id, section }, index) => {
      const current = groups.at(-1);
      if (current && current.heading === section) current.children.push(children[index]!);
      else if (section) groups.push({ id, heading: section, children: [children[index]!] });
    });
  return (
    <kit.KitGrid list divided arrange={layout} {...{ density, listRowGap, group, groups }}>
      {children}
    </kit.KitGrid>
  );
}
/** A row as the row point's contract gives it to an extension (`listPoints.points.row`). */
function rowPoint(row: ListRow) {
  const { id, title, meta, fact, badge, value, body, goto } = row;
  const given = { meta, fact, badge, value, body, goto };
  return {
    item: id,
    title,
    ...Object.fromEntries(Object.entries(given).filter(([, text]) => text !== undefined)),
  };
}

export function List(input: ListProps) {
  const { style } = input;
  const grid = isListGrid(input);
  const density = kit.useKit().density;
  const state = kit.useComponentState();
  const { screen, component } = kit.usePartContext();
  const open = kit.useControlValue(`${screen}/${component}/more`, false);
  const { words, lang } = kit.useWords();
  const label = open ? words.peekLess : words.peekMore;
  const more = input.overflow === "peek" && input.rows.length > c.peekLimit;
  const visibleRows = more && !open ? input.rows.slice(0, c.peekLimit) : input.rows;
  const rows = visibleRows.map((row) =>
    (row.trail === "badge" || row.trail === "value") && !row.value ? { ...row, trail: "none" as const } : row,
  );
  const frame =
    style === "shelf" || (input.group === "sections" && state === "filled")
      ? "plain"
      : style === "cards" || grid
        ? "cards"
        : "inset";
  const enhancedShelf =
    style === "shelf" &&
    (input.aspect !== "wide" || input.rows.some((row) => row.badge || row.progress !== undefined));
  return (
    <kit.KitCard
      style={frame}
      density={density}
      padded={frame === "inset" && state !== "empty" && rows.some((row) => row.mark === "highlight")}
    >
      {state === "loading" ? (
        grid || enhancedShelf ? (
          <ListRows {...input} rows={rows} enhancedShelf={enhancedShelf} pending />
        ) : (
          <kit.KitSkeleton
            rows={rows.length}
            items={rows.map((row) =>
              style === "shelf"
                ? skeletonRow(row, input.lead)
                : {
                    ...skeletonRow(row, input.lead, true),
                    accessory: kit.recordAccessory({
                      row,
                      style: style ?? "inset",
                      trail: input.trail,
                      density,
                      tone: row.tone,
                      pending: true,
                      reserveChevron: rows.some((entry) => entry.goto && entry.trail === "chevron"),
                    }),
                  },
            )}
            {...(style !== "shelf" && { rowAlign: "center" as const })}
            {...{ density }}
          />
        )
      ) : state === "empty" ? (
        <kit.KitEmpty part="title" />
      ) : (
        <>
          <ListRows {...input} rows={rows} enhancedShelf={enhancedShelf} />
          {more && (
            <kit.KitRow part="more" role="button" expanded={open} {...{ label, density }}>
              {!open && (
                <kit.KitText part="count" role="caption" tone="muted">
                  {words.peekCount(c.numberLine(input.rows.length - rows.length, lang))}
                </kit.KitText>
              )}
              <kit.KitText part="more_label" role="label" tone="accent">
                {label}
              </kit.KitText>
            </kit.KitRow>
          )}
        </>
      )}
    </kit.KitCard>
  );
}
