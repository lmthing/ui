import type { ScreenLike } from "../agent";
import { emptyLine } from "../copy";
import type { Definition } from "../probes";

export function isDerivedViewTarget(def?: Definition): boolean {
  const meta = def?.meta;
  return meta?.region === "body" && (meta.id === "List" || meta.group === "data");
}

type Entry = ScreenLike["components"][number];

export function withoutViewBindings(entry: Entry, key: string): Entry {
  const { filter: _filter, ...props } = entry;
  const options = props[key];
  if (Array.isArray(options))
    props[key] = options.map((option: unknown) => {
      if (!option || typeof option !== "object" || Array.isArray(option)) return option;
      const { view: _view, ...rest } = option as Record<string, unknown>;
      return rest;
    });
  return props;
}

function bindControl(entry: Entry, key: string, target: Entry): Entry {
  const unbound = withoutViewBindings(entry, key);
  const options: unknown = unbound[key];
  if (!Array.isArray(options) || !options.every((option) => typeof option?.label === "string"))
    return unbound;
  const empty = emptyLine();
  if (target.c !== "List")
    return { ...unbound, [key]: options.map((option) => ({ ...option, view: { panel: target.id, empty } })) };

  const categories = new Set(
    Array.isArray(target.rows)
      ? target.rows.flatMap((row) => (typeof row?.category === "string" ? [row.category] : []))
      : [],
  );
  const single = key === "options" || entry.style === "choose";
  const isAll = (label: string) => single && label === "All";
  const matches = options.map(({ label }) => (!isAll(label) && categories.has(label) ? label : undefined));
  if (
    !matches.some((match) => match !== undefined) ||
    options.some(({ label }, index) => matches[index] === undefined && !isAll(label))
  )
    return unbound;

  return {
    ...unbound,
    filter: { list: target.id, field: "category" },
    [key]: options.map((option, index) => ({ ...option, view: { match: matches[index], empty } })),
  };
}

/** Bind a composition's data controls only when there is one unambiguous sibling. */
export function bindDataViews(screen: ScreenLike, defs: Record<string, Definition>): ScreenLike {
  const targets = screen.components.filter(({ c }) => isDerivedViewTarget(defs[c]));
  if (targets.length !== 1) return screen;
  return {
    ...screen,
    components: screen.components.map((entry) => {
      const key = defs[entry.c]?.meta.dataView;
      return key ? bindControl(entry, key, targets[0]!) : entry;
    }),
  };
}
