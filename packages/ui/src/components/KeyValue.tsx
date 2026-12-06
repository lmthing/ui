import { z } from "zod";
import {
  probesFor,
  clip,
  icon,
  itemVariantProps,
  itemsOf,
  placeholderTitle,
  placeholderValue,
  pointFields,
  screenId,
  secretRevealKey,
  secretRevealMatches,
  text,
  thingOf,
  variantProps,
  type FallbackInput,
  type Meta,
  type Probe,
  type Props,
  type ThemeDensity,
} from "../catalog";
import * as kit from "../kit";
import { prompt } from "../entry/prompt-KeyValue.generated";

export const meta = {
  id: "KeyValue",
  status: "ready",
  group: "content",
  purpose: prompt.purpose,
  pick: prompt.pick,
  writeHints: prompt.writeHints,
  region: "body",
  weight: 2,
  tier: "phone",
  realPath: "Fields of one record in the on-device database.",
  variants: {
    arrange: ["rows", "grid"],
    lead: ["icon", "none"],
  },
  items: {
    key: "pairs",
    parts: ["root", "label", "value", "icon", "reveal", "reveal_icon", "copy", "copy_icon"],
    readSecrets: { fields: ["value"], when: { masked: true } },
    revealSecrets: { part: "reveal", fields: ["label", "value"] },
    variants: { tone: ["neutral", "good", "warn", "bad"], mark: ["none", "highlight", "muted"] },
  },
  variantParts: { "lead.none": { hides: ["icon"] } },
  states: ["filled", "empty", "loading"],
  actions: {
    items: { reveal: ["toggle"], copy: ["copy"], value: ["press"] },
    when: { reveal: { masked: true }, copy: { masked: true }, value: { linked: true } },
  },
  live: {
    derive: ({ pairs }) => ({
      pairs: (pairs as { goto?: string }[]).map((pair) => ({ ...pair, linked: Boolean(pair.goto) })),
    }),
  },
  partTiers: { reveal: "ok", copy: "ok" },
  confirmParts: ["copy"],
} as const satisfies Meta;

const pairProps = z.strictObject({
  label: text(20),
  value: text(100),
  goto: screenId.optional(),
  icon: icon.optional(),
  status: z.boolean().optional(),
  ...itemVariantProps(meta.items.variants),
});
export const props = z
  .strictObject({
    ...variantProps(meta.variants),
    masked: z.boolean().optional(),
    pairs: z.array(pairProps).min(1).max(6),
  })
  .refine(({ pairs, masked }) => pairs.filter((pair) => pair.status).length <= (masked ? 0 : 1), {
    path: ["pairs"],
    message: "Mark at most one unmasked pair as the primary status",
  })
  .refine(
    ({ pairs, masked }) => pairs.every((pair) => pair.value.length <= (masked ? 28 : pair.status ? 20 : 100)),
    {
      path: ["pairs"],
      message: "Keep statuses to 20 characters and masked values to 28",
    },
  )
  .refine(({ pairs, masked }) => pairs.every((pair) => !pair.goto || (!masked && !pair.status)), {
    path: ["pairs"],
    message: "Only an unmasked, non-status value can link to a screen",
  })
  .overwrite((value) =>
    value.lead === "none"
      ? { ...value, pairs: value.pairs.map((pair) => ({ ...pair, icon: undefined })) }
      : value,
  );

export function fallback({ cast, lang }: FallbackInput): z.input<typeof props> {
  const thing = thingOf(cast);
  const item = itemsOf(cast, 1)[0];
  const pairs = (thing?.fields ?? [])
    .flatMap((field) => {
      const value = item?.[field];
      const readable = field
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .replace(/[_-]+/g, " ")
        .trim();
      const label = clip(readable.charAt(0).toUpperCase() + readable.slice(1), 20);
      return label && typeof value === "string" && value.trim()
        ? [{ label, value: clip(value.trim(), 100) }]
        : [];
    })
    .slice(0, 4);
  return {
    pairs: pairs.length
      ? pairs
      : [0, 1].map((index) => ({ label: placeholderTitle(index, lang), value: placeholderValue })),
  };
}

const facts = [
  { label: "Room", value: "Bathroom", icon: "home" },
  { label: "Bright light", value: "Indirect", icon: "sun" },
  { label: "Water (days)", value: "7", icon: "drop" },
  { label: "Last watered", value: "Mon, 16 Nov", icon: "calendar" },
] as const;
export const examples = [
  { pairs: [...facts] },
  {
    arrange: "grid",
    pairs: [
      { label: "Breed", value: "Labrador", icon: "dog" },
      { label: "Walks a week", value: "5" },
      { label: "Owner", value: "Alex", icon: "user" },
      { label: "Notes", value: "Quiet parks" },
    ],
  },
  { pairs: [...facts] },
  { pairs: [...facts] },
  { pairs: [...facts] },
  { lead: "none", pairs: [...facts] },
  {
    pairs: [
      { label: "Plant health", value: "Healthy", icon: "heart", tone: "good", status: true },
      ...facts.slice(1),
    ],
  },
  {
    pairs: [
      { label: "Soil moisture", value: "Dry", icon: "drop", tone: "warn", status: true },
      ...facts.slice(1),
    ],
  },
  {
    pairs: [
      { label: "Drainage", value: "Blocked", icon: "filter", tone: "bad", status: true },
      ...facts.slice(1),
    ],
  },
  { pairs: [facts[0], facts[1], { ...facts[2], mark: "highlight" }, facts[3]] },
  { pairs: [facts[0], facts[1], facts[2], { ...facts[3], mark: "muted" }] },
  { masked: true, pairs: [{ label: "Walk entry code", value: "DEMO-042" }] },
  {
    pairs: [
      { label: "Order status", value: "Ready for pickup", tone: "good", status: true },
      { label: "Order no.", value: "LC-104" },
      { label: "Pickup", value: "Friday, 3–5 pm" },
      {
        label: "Instructions",
        value: "Use the side entrance and bring the printed receipt to the collection bench.",
      },
    ],
  },
  {
    pairs: [
      { label: "Latest release", value: "Orlando in Love", icon: "music" },
      { label: "Spotify", value: "Open in Spotify", goto: "spotify_artist", icon: "link" },
      { label: "Follow status", value: "Followed", status: true, tone: "good", icon: "check" },
    ],
  },
  {
    pairs: [
      { label: "Last updated", value: "Friday at 2:40 pm", icon: "clock" },
      { label: "Reference", value: "LC-104" },
      { label: "Task", value: "Swap out the derailleur cage" },
      { label: "Free bays", value: "7" },
      { label: "Total bays", value: "12" },
    ],
  },
] satisfies z.input<typeof props>[];

const { choose, write, read } = probesFor("KeyValue");
export const probes = [
  choose("the facts about one plant: room, light, water interval"),
  choose("Show the names of all my plants in tappable rows so I can pick a record, with no photos.", "List"),
  write("One plant in the bathroom, bright indirect light, watered every seven days"),
  {
    ...write(
      "For one plant, put four label-and-value facts in a two-column grid: Room is Bathroom, Light is Indirect, Water is Weekly and Pot is Ceramic.",
    ),
    variant: { axis: "arrange", value: "grid" },
  },
  {
    ...write(
      "Show one row labelled Walk entry code, with the synthetic example value DEMO-042. Start with that value masked until I tap to reveal it.",
    ),
    expectProps: { masked: true },
    fields: { "pairs.0.label": "Walk entry code", "pairs.0.value": "DEMO-042" },
  },
  {
    ...write("Show Order status: Ready for pickup as the primary status, then Order number: LC-104."),
    fields: { "pairs.0.label": "Order status", "pairs.0.status": true },
  },
  read("Show the hidden walk entry code", { address: "k1/r1/reveal", action: "toggle" }, 11),
  {
    ...write(
      'Show a Spotify fact with value "Open in Spotify" that links to the supplied screen "spotify_artist".',
    ),
    fields: { "pairs.0.value": "Open in Spotify", "pairs.0.goto": "spotify_artist" },
  },
  read("Open in Spotify", { address: "k1/r2/value", action: "press" }, 13),
] satisfies Probe[];

type Pair = Props<typeof props, typeof meta>["pairs"][number];

const valueRole = (value: string) =>
  /^\d+(?:\s+\p{L}+)?$/u.test(value) && value.length <= 6 ? "number" : "body";

function MaskedValue({ pair, loading, density }: { pair: Pair; loading: boolean; density: ThemeDensity }) {
  const { screen, component } = kit.usePartContext();
  const {
    words: { secretValue: copy },
  } = kit.useWords();
  const grant = kit.useControlValue<unknown>(
    secretRevealKey(`${screen}/${component}/${pair.id}/reveal`),
    undefined,
  );
  const shown = secretRevealMatches(grant, [pair.label, pair.value]);
  const value = shown && !loading ? pair.value : copy.mask;
  if (loading)
    return <kit.KitSkeleton shape="figure" inset="none" density={density} content={[["body", value]]} />;
  const reveal = (
    <kit.KitAction
      part="reveal"
      action="toggle"
      icon={shown ? "lock" : "eye"}
      kind="quiet"
      a11y={shown ? copy.hide(pair.label) : copy.reveal(pair.label)}
    />
  );
  return (
    <kit.KitGrid fitLast density={density}>
      <kit.KitText part="value">{value}</kit.KitText>
      <kit.KitContent lead={reveal} leadingAlign="row" density={density}>
        <kit.KitAction
          part="copy"
          action="copy"
          icon="clipboard"
          value={pair.value}
          kind="quiet"
          a11y={copy.copy(pair.label)}
          copiedLabel={copy.copied}
        />
      </kit.KitContent>
    </kit.KitGrid>
  );
}

function PairRow({
  pair,
  horizontal,
  density,
  loading,
  masked,
}: {
  pair: Pair;
  horizontal: boolean;
  density: ThemeDensity;
  loading: boolean;
  masked: boolean;
}) {
  const lead = pair.icon && <kit.KitIcon name={pair.icon} tone="muted" part="icon" decorative={loading} />;
  const linked = !!pair.goto && !loading;
  return (
    <kit.KitRow
      {...(loading ? { part: null } : { item: pair.id })}
      label={pair.label}
      {...(!loading && !pair.status && { tone: pair.tone, mark: pair.mark })}
      inline={!horizontal}
      fitContent={!horizontal}
      density={density}
      leading={lead}
      leadingAlign={linked && horizontal ? "row" : "line"}
    >
      <kit.KitGrid
        arrange={horizontal && !masked && pair.value.length <= 28 ? "grid" : "rows"}
        keyColumn
        fitLast={linked}
        density={density}
      >
        {loading ? (
          <kit.KitSkeleton
            shape="figure"
            inset="none"
            density={density}
            content={[["caption", pair.label]]}
          />
        ) : (
          <kit.KitText role="caption" tone="muted" part="label" density={density} breakLongWords>
            {pair.label}
          </kit.KitText>
        )}
        {masked ? (
          <MaskedValue pair={pair} loading={loading} density={density} />
        ) : (
          <PairValue {...{ pair, loading, horizontal }} />
        )}
      </kit.KitGrid>
    </kit.KitRow>
  );
}

function PairValue({ pair, horizontal, loading }: { pair: Pair; horizontal: boolean; loading: boolean }) {
  const figure = valueRole(pair.value) === "number" && !pair.goto;
  const role = horizontal && figure ? "number" : "body";
  if (loading)
    return (
      <kit.KitSkeleton
        shape="figure"
        inset="none"
        density="comfortable"
        content={[[figure ? "body" : role, pair.value, role === "number" && horizontal ? "end" : "start"]]}
      />
    );
  if (pair.goto)
    return (
      <kit.KitText part={null} density="comfortable">
        <kit.KitText part="value" goto={pair.goto} density="comfortable" breakLongWords>
          {pair.value}
        </kit.KitText>
      </kit.KitText>
    );
  return (
    <kit.KitText
      role={role}
      part="value"
      density="comfortable"
      {...(role === "number" && { align: "end" })}
      numberScale="compact"
      tabular={figure}
      breakLongWords
      {...(pair.status && { emphasis: "strong", tone: pair.tone === "neutral" ? "text" : pair.tone })}
    >
      {pair.value}
    </kit.KitText>
  );
}

/** A pair as the row point's contract gives it to an extension (`keyValuePoints.points.row`). */
function pairPoint(pair: Pair) {
  return {
    item: pair.id,
    ...pointFields(pair, ["label", "value", "icon", "tone", "mark", "status", "goto"]),
  };
}

export function KeyValue({ arrange, pairs, masked = false }: Props<typeof props, typeof meta>) {
  const state = kit.useComponentState();
  const density = kit.useKit().density;
  const grid = arrange === "grid";
  const spacing = grid ? "compact" : density;
  const hasIcons = pairs.some((pair) => pair.icon);
  // An extension at the row point (trial parts T6b) draws each unmasked pair from its contract's props.
  const Row = kit.usePoint("row");
  const rows = pairs.map((pair) =>
    Row && !masked && state === "filled" ? (
      <Row key={pair.id} {...pairPoint(pair)} />
    ) : (
      <PairRow
        key={pair.id}
        pair={pair}
        horizontal={!grid}
        density={spacing}
        loading={state === "loading"}
        masked={masked}
      />
    ),
  );
  return (
    <kit.KitCard look="grouped" density={density} part="root" padded={grid && state !== "empty"}>
      {state === "empty" ? (
        <kit.KitEmpty part="label" />
      ) : grid ? (
        <kit.KitGrid arrange={arrange} density={spacing}>
          {rows}
        </kit.KitGrid>
      ) : (
        <kit.KitRowGroup leadingWidth={hasIcons ? "avatar" : undefined} density={spacing} separatorInset="md">
          {rows}
        </kit.KitRowGroup>
      )}
    </kit.KitCard>
  );
}
