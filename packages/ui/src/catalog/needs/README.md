# catalog/needs

What a component needs from an app's records (packs are used, decisions 28 and 29), derived from its own props
schema and meta: the cells of its rows, its other data props, the actions it declares, and why a host cannot place
it from records at all. One source: the component; the harness reads it, never restates it.

- `field-needs.ts` `componentNeeds(def)` and `fieldNeed(name, schema)`.
