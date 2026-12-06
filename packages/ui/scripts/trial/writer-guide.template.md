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
   examples that pass `props`. The first is drawn in the app until the person's records fill it.
4. `export function <Id>(props: Props<typeof props, Meta>) { ... }` the view. Destructure in the parameter list.

Import lines, exactly as needed (name every import one by one, no `* as`, no default imports):

```ts
import { z } from "zod";
import { text, type Meta, type Props } from "../catalog";
import { KitCard, KitText } from "../kit";
```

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

- No state, effects, refs, context, timers, network, storage, `window`, `document`, `globalThis`, `eval`,
  `Function`, dynamic `import()`, `require`, classes, `this`, `async`, generators, getters or setters.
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
