# How a trial part is written

A trial part is one file `src/trial/<Id>.tsx` and its prompt file `src/trial/<Id>.prompt.md`. It is looks only:
values in, kit pieces and theme tokens out. A code check reads the source and fails anything not listed here.
It is then type checked (strict TypeScript, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`), built
and drawn once in a phone frame. Write it so it passes all four the first time.

## The file

The file exports exactly these, in this order, and nothing else at the top level except `import` lines and
`const` values or `function` declarations the view uses:

1. `export const meta = { ... } as const satisfies Omit<Meta, "purpose" | "pick">;` with `id` equal to the file
   name, `group` one of `structure content data signature`, `region: "body"`, `weight` 1, 2 or 3, `tier: "phone"`,
   `realPath` (one line: where the values come from on the phone), `parts` (part names in snake_case, the first is
   `root`, each one used once as `part="..."` on a kit tag), `states: ["filled"]`. Nothing else: no actions,
   clocks, media, variants or controls.
2. `export const props = z.strictObject({ ... });` with only the zod members below. Use `text(n)` for every
   shown string (n is the longest it may be). Optional props use `.optional()`.
3. `export const examples = [ { ... }, { ... } ] satisfies z.input<typeof props>[];` two or three realistic
   examples that pass `props`, for the first render check (the app always draws the person's own records).
4. `export function <Id>(props: Props<typeof props, Meta>) { ... }` the view. Destructure in the parameter list.

Import lines, exactly as needed (name every import one by one, no `* as`, no default imports):

```ts
import { z } from "zod";
import { text, type Meta, type Props } from "../catalog";
import { KitCard, KitText } from "../kit";
```

## Data props: how the person's records reach the part

The part is placed on one screen of one app. Its values are never typed in: each data prop is bound to that
screen's records, for the role looking at it, and redrawn whenever the records change. The request names the
screen's records and their fields (`data`). A prop can be bound only in one of these shapes, so give every value
that comes from records exactly one of them:

- **A list of records**: `z.array(z.strictObject({ ... })).max(n)`, one row per record, each cell `text(n)`
  (any field shown as the app writes it: a name, a status label, a date), `z.number()` or `z.int()` (a number
  field) or `z.boolean()` (a yes or no field). Mark a cell `.optional()` when the field can be empty.
- **A split by a status**: `z.array(z.strictObject({ label: text(n), value: z.int() })).max(n)`: one row per value
  of one choice field, in the app's order, with how many records have it (zero included).
- **A count or a total**: `z.int()` or `z.number()`: how many records, how many have one status, or the sum of one
  number field. Take two counts (for example `done` and `total`) when the part shows a share of a whole.
- **Fixed words**: any other `text(n)`, `z.enum([...])` or `z.boolean()` prop is written once by whoever places the
  part (a title, a unit, which tone stands for a status). Never use a fixed prop for something records change.

The part does the arithmetic itself (a share is `done / Math.max(1, total)`). To colour rows by status, take the
status as a text cell and a fixed list `tones: z.array(z.strictObject({ label: text(n), tone: z.enum(["good",
"warn", "bad", "neutral"]) })).max(8)` that says which tone each status label gets, and look each label up with
`new Map(tones.map((t) => [t.label, t.tone] as const)).get(row.status)`. Give every row and value something a person can
read (`<KitText>` children or a `<KitTrail value>`); a `label` attribute alone is read aloud, never shown.
An `id` or `item` the kit asks for (a `KitBars` point, a `KitTile`) is `r1`, `r2`, ... in order (`` `r${i + 1}` ``);
any other id fails the render with "Invalid address segments".

**Rows a person can tap.** When each row of a list stands for one record (a plant, a walk), let a tap open it:
give the row an optional `goto: text(64).optional()` cell and draw each row inside
`<KitItem item={`r${i + 1}`} goto={row.goto} label={row.name}>` (`label` is the row's own name text). Never set
`goto` yourself and never bind it: the app sets it only when the screen's rows open a record, and the kit does the
press. Only one list in a part may do this. A split by status or a count has no rows to tap.

## What the kit can and cannot draw

It draws: words and numbers (`KitText`, `KitFigure`, `KitHeader`), icons (`KitIcon`: a thermometer, a pie chart
and about 150 more), cards and tiles tinted by tone or one of 14 named swatches (`KitCard`, `KitTile`), rows and
row groups, a grid of two or three columns (`KitGrid`), a strip that scrolls sideways (`KitStrip`), a horizontal
meter filled to a ratio (`KitMeter`), a bar chart of labelled values (`KitBars`), one ring filled to one share
with words inside (`KitRing`), a small trend line (`KitSpark`), seven on or off days (`KitWeekStrip`) and a track
of steps filled up to a point (`KitStepsTrack`).

It cannot draw: a pie or donut split into several coloured shares (`KitRing` fills one arc only), a bar stacked
from several shares, anything that fills upwards (a thermometer or tank shape), a chart with axes or several
lines, a dial with a needle, a map, free shapes, sizes or positions. When the request asks for one of these, draw
the nearest honest thing it can only when the person's point survives (a filling meter with a thermometer icon
for "a thermometer that fills up"); a judge looks at the drawing next to the person's words and sends back a
drawing that pretends to be something else.

## The prompt file

```md
## Purpose

One line: what the part shows.

## Pick

One line: when a screen should use it, and which existing component to use instead when that fits better.

## Writer

- One line per hint for whoever fills its props.
```

No links, no code, no HTML in the prompt file.

## Allowed imports

- `zod`: `z.strictObject`, `z.object`, `z.string`, `z.number`, `z.int`, `z.boolean`, `z.enum`, `z.literal`, `z.array`, `z.union`, `z.iso`.
- `../catalog`: `text(...)`, `icon`, `screenId`, `photo`, `isoDate`, `clock`, `variantProps(...)`, `itemVariantProps(...)`, `probesFor(...)`, `thingOf(...)`, `titleOf(...)`, `detailOf(...)`, `itemsOf(...)`, `placeholderTitle(...)`, `clip(...)`, `numberLine(...)`, `searchLine(...)`, `localeOf(...)`, `wordsFor(...)`, `placeholderValue`, `subjectKinds`, `photoOrImage(...)`, `imageSlotFor(...)`, `photoVisible(...)`, `emptyLine(...)`, `moreLine(...)`, `totalLine(...)`, `goalLine(...)`, `stepLine(...)`, `streakLine(...)`, `clockLine(...)`, `leftLine(...)`, `trendWord(...)`, `appointmentDate(...)`, `actionsPoints`, `articlePoints`, `barsPoints`, `bubblesPoints`, `calendarPoints`, `checklistPoints`, `choicePoints`, `fileListPoints`, `filterBarPoints`, `galleryPoints`, `keyValuePoints`, `listPoints`, `mapPinsPoints`, `passCardPoints`, `peoplePoints`, `progressPoints`, `reviewPoints`, `rollupRowsPoints`, `routePoints`, `sheetPoints`, `signInOptionsPoints`, `statsPoints`, `swipeStackPoints`, `timelinePoints`, `workQueueRowPoints`, `collectionPoints`; types `Meta` and `Props` (`import { type Meta, type Props }`).
- `../kit`: the tags below, `useKit` and `useKitState`.
- `react`: types only (`import type { ReactNode } from "react"`). The JSX runtime is implicit.

The view may call only `useKit()` from the kit, and only as `useKit().density`, `useKit().motion`, `useKit().lang`, `useKit().style` (for example
`const { density } = useKit();`). The other kit hooks are not given to a trial part by the phone: do not use them.

**State that stays inside the part** (an expand and collapse, a toggle between two views, a local filter) is the
one exception, through `useKitState` only: `const [open, toggle] = useKitState(false);` (or a fixed word, such as
`useKitState("all")`) as a statement at the top of a component's body, before anything but other `const` lines.
Read the value freely; give the handle only to `<KitSwitch local={toggle} label="...">`, which flips a yes-or-no
value or, with `value="done"`, sets the word. The state never reaches records, the app or other screens.

## Allowed globals

- `undefined`
- `NaN`
- `Infinity`
- `String(...)`
- `Number(...)`, `Number.isFinite`, `Number.isInteger`, `Number.isNaN`, `Number.parseFloat`, `Number.parseInt`
- `Boolean(...)`
- `Math.min`, `Math.max`, `Math.round`, `Math.floor`, `Math.ceil`, `Math.abs`, `Math.sign`, `Math.trunc`, `Math.pow`, `Math.sqrt`, `Math.hypot`, `Math.log10`, `Math.PI`
- `Object.keys`, `Object.hasOwn`
- `Array.isArray`, `Array.from`, `Array.of`
- `JSON.stringify`
- `Date.UTC`, `Date.now`, `Date.parse`

`new` only for: `Date`, `Set`, `Map`, `Intl.NumberFormat`, `Intl.DateTimeFormat`.

## Kit tags and the attributes each takes

Only these tags, only these attributes, only fixed values or values from props. Never pass a function, a ref, a
spread (`{...x}`) or a style object. `style` takes one fixed word. `photo` and `goto` take a value straight from
props or a fixed word, never a built string. Raw elements (`div`, `span`, `img`) and React Native elements are
not allowed. Colours, sizes and fonts come only from the kit's roles and tones: no hex colours, no pixel numbers.

- `<KitText>` children: ReactNode; role?: "number" | "display" | "heading" | "title" | "body" | "label" | "caption"; tone?: TextTone; align?: "start" | "center" | "end"; part?: string | null; lines?: number; tabular?: boolean; numberScale?: "display" | "compact"; strike?: boolean; breakLongWords?: boolean; live?: "polite"; announce?: "status" | "alert"; goto?: string | undefined; item?: string | undefined; emphasis?: "emphasis" | "quiet" | "normal" | "hero" | "strong" | undefined; density?: ThemeDensity | undefined
- `<KitIcon>` name?: IconName | undefined; part?: string; tone?: IconTone; scale?: "sm" | "md" | "lg"; decorative?: boolean; hidden?: boolean; loading?: boolean
- `<KitPhoto>` photo?: PhotoInput | undefined; shape?: "square" | "wide" | "tall" | "thumb" | "avatar" | "round" | "panorama"; aspect?: "auto" | "square" | "wide" | "tall"; part?: string | null; label?: string; initials?: string | undefined; monogram?: string; decorative?: boolean; ring?: "muted" | "accent" | "none"; loading?: boolean; error?: ReactNode; caption?: ReactNode
- `<KitCard>` children: ReactNode; style?: CardStyle; part?: string; look?: "surface" | "tinted" | "outlined" | "grouped"; surface?: SurfaceFinish; density?: ThemeDensity; align?: "start" | "center"; tone?: "good" | "warn" | "bad" | "neutral"; clip?: boolean; goto?: string | undefined; label?: string; padded?: boolean; inset?: "none" | "md"; swatch?: "black" | "white" | "grey" | "navy" | "blue" | "green" | "olive" | "red" | "pink" | "purple" | "yellow" | "orange" | "brown" | "beige"
- `<KitRow>` emphasis?: "quiet" | "normal" | "hero" | undefined; density?: ThemeDensity | undefined; label: string; inset?: "none" | "md"; surface?: SurfaceFinish | undefined; children: ReactNode; leading?: ReactNode; trailing?: ReactNode; goto?: string | undefined; lineRole?: "number" | "display" | "heading" | "title" | "body" | "label" | "caption"; role?: "text" | "group" | "button"; expanded?: boolean; selected?: boolean; mark?: "muted" | "none" | "highlight" | "new" | undefined; leadingAlign?: "start" | "line" | "row"; centerContent?: boolean; leadingWidth?: "avatar" | undefined; inline?: boolean; fitContent?: boolean; part?: string | null; item?: string; tone?: TextTone | "neutral" | undefined
- `<KitItem>` item: string; goto?: string | undefined; label: string; children: ReactNode
- `<KitBlock>` label: string; children: ReactNode; leading?: ReactNode; trailing?: ReactNode; goto?: string | undefined; lineRole?: "number" | "display" | "heading" | "title" | "body"; tone?: "good" | "warn" | "bad" | "neutral"; surface?: SurfaceFinish; leadingAlign?: "line" | "row"; centerContent?: boolean; inset?: "none" | "md"; density?: ThemeDensity | undefined; emphasis?: "quiet" | "normal" | "hero" | undefined
- `<KitContent>` lead?: ReactNode; lineRole?: "heading" | "title" | "body"; leadingAlign?: "line" | "row"; inset?: "none" | "md"; group?: "content" | "response"; rhythm?: "close" | "flush"; align?: "start" | "center"; children: ReactNode; density?: ThemeDensity | undefined; emphasis?: "quiet" | "normal" | "hero" | undefined
- `<KitGrid>` columns?: 3 | 2; fitLast?: boolean; keyColumn?: boolean; density?: ThemeDensity | undefined; list?: boolean; divided?: boolean; listRowGap?: "cards" | "group" | undefined; group?: "none" | "sections" | "dates"; groups?: readonly { id: string; heading: string; children: ReactNode; }[]; children: ReactNode; arrange?: "rows" | "grid" | "strip"; overflow?: "all" | "page" | undefined
- `<KitStrip>` children: ReactNode; pages?: boolean; fullPages?: boolean; overflow?: "all" | "page" | undefined; density?: ThemeDensity | undefined; list?: boolean
- `<KitTile>` item: string; icon: IconName; label: string; badgeTone?: "muted" | "accent"; goto?: string | undefined; disabled?: boolean; action?: "start" | "toggle" | "press" | "stop"; layout?: "row" | "stack"; density?: ThemeDensity | undefined
- `<KitEmpty>` icon?: IconName; artwork?: ReactNode; part?: string | null; title?: string; sub?: string; fill?: boolean; tone?: "accent" | "good" | "bad" | "neutral"; decorativeIcon?: boolean; prominence?: "heading" | "body"; density?: ThemeDensity | undefined; announce?: "status" | "alert"; layout?: "inline" | "stacked"
- `<KitSkeleton>` rows?: number; lead?: "none" | "dot" | "box" | "time"; title?: string; share?: boolean; points?: { value: number; }[]; ring?: "md" | "lg"; inset?: "none" | "md" | "card"; aspect?: "auto" | "square" | "wide" | "tall" | "none" | "avatar"; contentGap?: "sm" | "xs"; lines?: SkeletonLine[] | undefined; content?: ["number" | "display" | "heading" | "title" | "body" | "label" | "caption", string | undefined, ("start" | "center" | "end")?, ("display" | "compact")?][]; kind?: "quiet" | "primary" | "secondary" | "danger"; label?: string | undefined; full?: boolean; items?: SkeletonItem[]; question?: string | undefined; look?: "cards" | "list"; playback?: boolean; centered?: boolean; split?: boolean; density?: ThemeDensity | undefined; emphasis?: "quiet" | "normal" | "hero" | undefined; shape?: "rows" | "pairs" | "headline" | "media" | "ring" | "trend" | "bars" | "figure" | "options" | "control"; rowAlign?: "center"
- `<KitState>` children?: ReactNode; loading?: ReactNode; retain?: boolean; message?: string | undefined; part?: string | null; icon?: IconName | undefined; density?: ThemeDensity | undefined
- `<KitTrail>` kind: "none" | "check" | "chevron" | "value" | "badge" | "toggle"; label?: string; value?: string | undefined; part?: string | null; disabled?: boolean; tone?: TextTone | undefined; density?: ThemeDensity | undefined; inline?: boolean | "end" | undefined
- `<KitHeader>` title: LayoutLine; meta?: LayoutLine | readonly LayoutLine[]; align?: "start" | "center"; density?: ThemeDensity | undefined
- `<KitLayoutText>` line: LayoutLine; density?: ThemeDensity | undefined; align?: "start" | "center" | "end"
- `<KitMetaLine>` title: LayoutLine; meta?: LayoutLine | readonly LayoutLine[]; align?: "start" | "center"; density?: ThemeDensity | undefined
- `<KitFigure>` caption?: ReactNode; density?: ThemeDensity | undefined; align?: "start" | "center" | "end"; media?: ReactNode; value?: LayoutLine
- `<KitRowGroup>` children: ReactNode; density?: ThemeDensity | undefined; leadingWidth?: "avatar" | undefined; separators?: boolean; separatorInset?: "md"; spacing?: "rows" | "groups"
- `<KitActionFooter>` children?: ReactNode; density?: ThemeDensity | undefined; align?: "start" | "end"
- `<KitAction>` label?: string | undefined; icon?: IconName | undefined; iconAfter?: boolean; mark?: string | undefined; kind?: ActionKind; tone?: "accent" | "bad" | "neutral"; align?: "start"; goto?: string | undefined; part?: string | null; contentParts?: { label?: string; icon?: string; }; a11y?: string; full?: boolean; action?: "start" | "check" | "toggle" | "send" | "play" | "pause" | "type" | "press" | "stop" | "select" | "set" | "increment" | "decrement" | "dismiss" | "seek" | "move" | "scan" | "copy"; value?: string | number | boolean; disabled?: boolean; copiedLabel?: string; pendingLabel?: string
- `<KitMeter>` label: string; amount: string; exactAmount?: string; ratio: number; tone?: "accent" | "good" | "warn" | "bad"; slim?: boolean; addressed?: boolean; loading?: boolean
- `<KitBars>` points?: (BarValue & { id: string; })[]; highlight?: number
- `<KitRing>` value: number; of: number; scale?: "md" | "lg"; part?: string; children?: ReactNode
- `<KitSpark>` points: number[]; tone?: "accent" | "good" | "warn" | "bad"; part?: string
- `<KitWeekStrip>` days: readonly boolean[]; part?: string
- `<KitStepsTrack>` style: "dots" | "bar" | "numbered" | "segmented"; count: number; at: number; part?: string
- `<KitRouteStop>` item: string; label: string; position: Position; children: ReactNode; goto?: string | undefined; mark?: "check" | "dot" | "route" | undefined
- `<KitBubble>` item: string; from: "me" | "them"; text: string; grouped?: boolean
- `<KitActionDivider>` label: string; part: string
- `<KitSwitch>` value?: string; label: string; selected?: boolean; children: ReactNode

Types the tags use:

- `ActionKind` = "quiet" | "primary" | "secondary" | "danger"
- `CardStyle` = "plain" | "inset" | "cards"
- `IconName` = "alert" | "square" | "key" | "check" | "dot" | "leaf" | "drop" | "dog" | "cat" | "calendar" | "calendar_days" | "clock" | "chevron_right" | "plus" | "minus" | "close" | "menu" | "search" | "settings" | "bell" | "bell_off" | "heart" | "star" | "bookmark" | "share" | "send" | "message" | "mail" | "phone" | "camera" | "image" | "video" | "mic" | "music" | "play" | "pause" | "undo" | "timer" | "alarm_clock" | "sun" | "moon" | "cloud" | "cloud_rain" | "thermometer" | "wind" | "flame" | "zap" | "battery" | "wifi" | "pin" | "map" | "navigation" | "compass" | "home" | "building" | "store" | "shopping_cart" | "shopping_bag" | "tag" | "gift" | "credit_card" | "wallet" | "banknote" | "piggy_bank" | "receipt" | "trending_up" | "trending_down" | "bar_chart" | "pie_chart" | "activity" | "target" | "trophy" | "medal" | "award" | "flag" | "user" | "users" | "user_plus" | "baby" | "smile" | "dumbbell" | "bike" | "footprints" | "heart_pulse" | "pill" | "stethoscope" | "apple" | "coffee" | "utensils" | "wine" | "pizza" | "carrot" | "sprout" | "flower" | "tree" | "mountain" | "waves" | "car" | "bus" | "plane" | "train" | "briefcase" | "graduation_cap" | "book_open" | "book" | "pencil" | "file_text" | "clipboard" | "clipboard_list" | "checklist" | "lock" | "unlock" | "shield" | "eye" | "link" | "paperclip" | "download" | "upload" | "trash" | "edit" | "filter" | "sliders" | "info" | "help" | "sparkles" | "lightbulb" | "palette" | "scissors" | "wrench" | "hammer" | "package" | "truck" | "recycle" | "globe" | "languages" | "gamepad" | "ticket" | "paw" | "shirt" | "bed" | "bath" | "sofa" | "lamp" | "chevron_left" | "arrow_left" | "more" | "external_link" | "quote" | "circle_check"
- `IconTone` = "text" | "muted" | "accent" | "onAccent" | "good" | "warn" | "bad"
- `LayoutLine` = { text?: string | undefined; part?: string | null; role?: "title" | "body" | "caption" | "figure" | "meta"; tone?: TextTone; lines?: number; strong?: boolean; breakLongWords?: boolean; compact?: boolean; tabular?: boolean; }
- `Position` = "start" | "end" | "middle"
- `SurfaceFinish` = "plain" | "tinted" | "outlined" | "card"
- `TextTone` = "text" | "muted" | "accent" | "onAccent" | "good" | "warn" | "bad"
- `ThemeDensity` = "compact" | "comfortable"

## Rules the check enforces

- No state but `useKitState`, no effects, refs, context, timers, network, storage, `window`, `document`,
  `globalThis`, `eval`, `Function`, dynamic `import()`, `require`, classes, `this`, `async`, generators, getters or setters.
- No top-level `let`, no top-level calls except `z.strictObject(...)`, `text(...)` and other listed helpers
  inside the exported `props`.
- Never read or write these names, in any form (`a.b`, `a["b"]`, destructuring, object keys): `constructor`, `prototype`, `__proto__`, `__defineGetter__`, `__defineSetter__`, `__lookupGetter__`, `__lookupSetter__`, `caller`, `callee`, `arguments`, and
  no name that starts with `_` or `$`.
- A lookup by a key known only at run time must use a `Map` (`new Map([["low", "warn"]]).get(level)`) or a
  null-prototype table (`const tones = { __proto__: null, low: "warn", high: "good" } as const;` then
  `tones[level]`). An ordinary object or array may not be indexed with a run-time key.
- Read arrays with `.at(i)` or a fixed number (`items[0]`), never `items[i]`.
- Change only values made in the same function (`const rows = [...items]; rows.sort(...)` is fine; `items.sort()`
  is not). Mutating methods: `push`, `pop`, `shift`, `unshift`, `splice`, `sort`, `reverse`, `fill`, `copyWithin`, `set`, `add`, `delete`, `clear`, `compile`.
- Event handlers are not allowed: a trial part shows values, it does not do anything when tapped.
- Strings shown to a person come from props, or are short fixed words.

## A complete part that passes

`src/trial/Milestone.tsx`:

```tsx
import { z } from "zod";
import { text, type Meta, type Props } from "../catalog";
import { KitCard, KitText } from "../kit";

export const meta = {
  id: "Milestone",
  group: "content",
  region: "body",
  weight: 2,
  tier: "phone",
  realPath: "A reached goal on one thing in the on-device database.",
  parts: ["root", "value", "title", "caption"],
  states: ["filled"],
} as const satisfies Omit<Meta, "purpose" | "pick">;

export const props = z.strictObject({ value: text(12), title: text(40), caption: text(80).optional() });

export const examples = [
  { value: "30 days", title: "Yoga every morning", caption: "Your longest run so far" },
  { value: "12", title: "Plants watered this week" },
] satisfies z.input<typeof props>[];

export function Milestone({ value, title, caption }: Props<typeof props, Meta>) {
  return (
    <KitCard surface="tinted" tone="good" part="root" padded align="center" label={title}>
      <KitText role="display" tone="accent" part="value" align="center">
        {value}
      </KitText>
      <KitText role="title" part="title" align="center">
        {title}
      </KitText>
      {caption && (
        <KitText role="body" tone="muted" part="caption" align="center">
          {caption}
        </KitText>
      )}
    </KitCard>
  );
}
```

`src/trial/Milestone.prompt.md`:

```md
## Purpose

Celebrate one reached milestone: a big value, what it counts and an optional line of praise.

## Pick

A goal the person reached, shown proudly on its own (a streak length, a count passed). A running count with history uses Streak.

## Writer

- Write value as the short reached figure with its unit, for example "30 days"; title says what it counts.
```
