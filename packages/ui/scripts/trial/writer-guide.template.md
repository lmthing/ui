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

{{imports}}

The view may call only `useKit()` from the kit, and only as {{kitHook}} (for example
`const { density } = useKit();`). The other kit hooks are not given to a trial part by the phone: do not use them.

**State that stays inside the part** (an expand and collapse, a toggle between two views, a local filter) is the
one exception, through `useKitState` only: `const [open, toggle] = useKitState(false);` (or a fixed word, such as
`useKitState("all")`) as a statement at the top of a component's body, before anything but other `const` lines.
Read the value freely; give the handle only to `<KitSwitch local={toggle} label="...">`, which flips a yes-or-no
value or, with `value="done"`, sets the word. The state never reaches records, the app or other screens.

## Allowed globals

{{globals}}

`new` only for: {{news}}.

## Kit tags and the attributes each takes

Only these tags, only these attributes, only fixed values or values from props. Never pass a function, a ref, a
spread (`{...x}`) or a style object. `style` takes one fixed word. `photo` and `goto` take a value straight from
props or a fixed word, never a built string. Raw elements (`div`, `span`, `img`) and React Native elements are
not allowed. Colours, sizes and fonts come only from the kit's roles and tones: no hex colours, no pixel numbers.

{{tags}}

Types the tags use:

{{types}}

## Rules the check enforces

- No state but `useKitState`, no effects, refs, context, timers, network, storage, `window`, `document`,
  `globalThis`, `eval`, `Function`, dynamic `import()`, `require`, classes, `this`, `async`, generators, getters or setters.
- No top-level `let`, no top-level calls except `z.strictObject(...)`, `text(...)` and other listed helpers
  inside the exported `props`.
- Never read or write these names, in any form (`a.b`, `a["b"]`, destructuring, object keys): {{forbidden}}, and
  no name that starts with `_` or `$`.
- A lookup by a key known only at run time must use a `Map` (`new Map([["low", "warn"]]).get(level)`) or a
  null-prototype table (`const tones = { __proto__: null, low: "warn", high: "good" } as const;` then
  `tones[level]`). An ordinary object or array may not be indexed with a run-time key.
- Read arrays with `.at(i)` or a fixed number (`items[0]`), never `items[i]`.
- Change only values made in the same function (`const rows = [...items]; rows.sort(...)` is fine; `items.sort()`
  is not). Mutating methods: {{mutating}}.
- Event handlers are not allowed: a trial part shows values, it does not do anything when tapped.
- Strings shown to a person come from props, or are short fixed words.

## A complete part that passes

`src/trial/Milestone.tsx`:

```tsx
{{sample}}
```

`src/trial/Milestone.prompt.md`:

```md
{{samplePrompt}}
```
