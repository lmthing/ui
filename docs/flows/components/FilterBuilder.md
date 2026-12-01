# FilterBuilder

## What it is

A structured multi-condition filter composer that lets a user construct, edit, and remove `property + operator + value` rules joined by an `AND` / `OR` combinator, displaying active conditions as individually removable pills.

## Where it is seen

| App | Platform | Source URL | Usage |
| --- | --- | --- | --- |
| Linear | Web, Desktop, iOS | https://linear.app/docs/filters | Structured property/operator filters (`Status is not Done`, `Priority is Urgent`) with `AND`/`OR` logic and removable filter pills. |
| Notion | Web, Desktop, iOS, Android | https://www.notion.com/help/views-filters-and-sorts | Multi-condition database filter builder with `property + operator + value` rules, `AND`/`OR` combinators, and quick add/remove controls. |

## Why nearest existing components and shared axes do not work

* **`FilterBar` (Core):** Constrained to 1–4 fixed single-value named option pickers plus a single sort label. It cannot express operators (`is`, `is not`, `contains`, `before`, `>=`), multiple rules on the same field, or `AND`/`OR` combinators.
* **`Chips` (Core):** Toggles a flat list of static labels with no field/operator/value structure.
* **`Search` (Core):** Free-text query input only; no structured rule composition.
* **Shared variant axes:** No shared axis (`arrange`, `detail`, `group`, `overflow`) adds rule-operator grammar or logical combinators to `FilterBar`.

## Data contract

* **Required fields:**
  * `availableFields`: settled schema of filterable properties (`Array<{ id: string; label: string; kind: "enum" | "text" | "number" | "date" | "boolean"; operators: string[]; options?: string[] }>`)
  * `rules`: active filter rules (`Array<{ id: string; field: string; operator: string; value: string | number | boolean | string[] }>`)
  * `combinator`: `"and" | "or"`
* **Optional fields:**
  * `matchCount`: settled count of matching records after applying current rules (`number`)
  * `canSaveView`: whether the host supports saving the filter set as a named view (`boolean`)
* **Settled data requirement:** `availableFields` (field IDs, types, allowed operators, and enum options) must come from the entity's settled schema; `matchCount` must come from a live query result.
* **When it must NOT be offered:**
  * When the collection has fewer than 3 filterable typed properties or only needs 1–4 simple single-value facets (use `FilterBar` or `Chips` instead).
  * When the query backend does not support operator-based predicate evaluation.

## Placement and pick line

* **Placement:** `data` pack (`packages/ui/src/packs/data/components/FilterBuilder.tsx`).
* **Pick:** Build, combine (`AND`/`OR`), and remove structured `field + operator + value` filter rules over a typed collection. Not simple fixed option pickers (`FilterBar`), flat toggle labels (`Chips`), or plain keyword search (`Search`).

## Slots

* `header` (compact active-rule pill strip below search in workspace views)
* `collection` / `context` (inside a filter sheet or workbench filter panel)

## Research records that use it

* [find_and_filter.md](../research/find_and_filter.md)

## States, motion and accessibility

* **States:**
  * `empty`: no active rules; displays a single `Add filter` affordance without cluttering the collection.
  * `filled`: active condition pills (`Field · operator · value`) with per-pill remove button, combinator toggle (`AND` / `OR` when ≥2 rules), `Add filter`, and `Clear all`.
  * `waiting`: keeps active pills visible and non-shifting while matching results refresh.
  * `error`: highlights an incomplete or invalid rule (e.g., invalid date range) inline with a clear fix cue without wiping other valid rules.
* **Motion:** Local `KitPresence` fade/cut on rule pill add/remove and `snappy` kit press feedback; instant cut under reduced motion. No signature animation.
* **Accessibility:** Each condition pill exposes a readable summary (`Remove filter: Priority is High`) and keyboard-reachable edit/remove buttons; rule editor controls move focus cleanly into the field → operator → value sequence and return focus to the pill or `Add filter` button on close.
