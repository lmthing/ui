import type { FieldNeed } from "../needs";
import { componentNeeds } from "../needs";
import type { Definition } from "../probes";
import { resolvePath } from "./bind-props";
import type { ComponentUse, PackModel, Rows, Source } from "./model-schema";
import { lookAxes, needTree, type NeedNode, type ScalarNeed } from "./need-tree";
import { listInfo, sourceInfo, type EnumScope, type SourceInfo } from "./source-info";

/** How one placement of a component is satisfied from the pack's model, or why it is not. */
export type UseReport = {
  component: string;
  roles: string[];
  shows: string;
  type: string;
  lines: string[];
  problems: string[];
};
export type ModelReport = {
  pack: string;
  uses: UseReport[];
  problems: string[];
  jobs: Record<string, string[]>;
};

const accepts: Record<ScalarNeed["kind"], readonly SourceInfo["kind"][]> = {
  month: ["month"],
  text: ["text", "words"],
  id: ["text", "words", "id", "goto", "enum"],
  integer: ["integer"],
  number: ["number", "integer"],
  money: ["money"],
  boolean: ["boolean"],
  enum: ["enum"],
  date: ["date"],
  time: ["time"],
  instant: ["instant"],
  photo: ["photo"],
  other: [],
};
/** Needs that name a thing, a service or an event: a person's name never fills them. */
const thingNames = new Set(["title", "service", "thing"]);

/** Why a scalar source cannot fill a scalar need; empty when it can. */
export function misfits(need: FieldNeed | ScalarNeed, info: SourceInfo): string[] {
  const out: string[] = [];
  if (!accepts[need.kind].includes(info.kind)) out.push(`needs ${need.kind}, gets ${info.kind}`);
  if (need.required && !info.required) out.push("required, but the field may be empty");
  if (
    (need.kind === "text" || need.kind === "id") &&
    need.max !== undefined &&
    (info.maxLength ?? 0) > need.max
  )
    out.push(`samples up to ${info.maxLength} characters, the input takes ${need.max}`);
  if (["integer", "number", "money"].includes(need.kind)) {
    if (need.min !== undefined && (info.min === undefined || info.min < need.min))
      out.push(`may go below ${need.min}`);
    if (need.max !== undefined && (info.max === undefined || info.max > need.max))
      out.push(`may go above ${need.max}`);
  }
  if (need.kind === "enum" && info.values?.some((value) => !need.values?.includes(value)))
    out.push(
      `values ${info.values.filter((v) => !need.values?.includes(v)).join(", ")} are not among ${need.values?.join(", ")}`,
    );
  if (need.subject === "person" && info.names !== "person") out.push("names a person, the field does not");
  if (thingNames.has(need.name) && info.names === "person") out.push("names a thing, the field holds people");
  if (info.fixed && !["enum", "boolean"].includes(need.kind)) out.push("a fact may not be fixed");
  return out;
}

type Walk = {
  model: PackModel;
  lines: string[];
  problems: string[];
  types: Set<string>;
  /** The identity type of the placement's roles, for a `me` filter. */
  identity?: string | undefined;
};
type Filter = { via?: string | undefined; where?: Readonly<Record<string, readonly string[]>> | undefined };

/** A filter on `rows` records, from records of `type`: `via` points at the type, `where` names fields and values. */
function checkFilter(walk: Walk, rows: string, type: string, filter: Filter, at: string) {
  const target = walk.model.types[rows];
  if (!target) return walk.problems.push(`${at}: no type ${rows}`);
  walk.types.add(rows);
  if (filter.via) {
    const via = resolvePath(walk.model, rows, filter.via)?.field;
    if (via?.kind !== "ref" || via.entity !== type)
      walk.problems.push(`${at}: ${rows}.${filter.via} does not point at ${type}`);
  }
  for (const [key, allowed] of Object.entries(filter.where ?? {})) {
    const field = target.fields[key];
    if (!field) {
      walk.problems.push(`${at}: ${rows} has no field ${key}`);
      continue;
    }
    for (const value of allowed) {
      if (value === "empty" && field.required) walk.problems.push(`${at}: ${rows}.${key} is never empty`);
      else if (value === "me" && (field.kind !== "ref" || field.entity !== walk.identity))
        walk.problems.push(
          `${at}: ${rows}.${key} is not the person signed in (no role identity ${field.kind === "ref" ? field.entity : key})`,
        );
      else if (
        field.kind === "enum" &&
        !["empty", "set"].includes(value) &&
        !field.values.some((v) => v.value === value)
      )
        walk.problems.push(`${at}: ${value} is not a value of ${rows}.${key}`);
    }
  }
}
type Where = Readonly<Record<string, readonly string[]>> | undefined;

function checkRows(
  walk: Walk,
  need: Extract<NeedNode, { node: "rows" }>,
  rows: Rows,
  type: string,
  at: string,
) {
  const target = walk.model.types[rows.rows];
  if (!target) return walk.problems.push(`${at}: no type ${rows.rows}`);
  checkFilter(walk, rows.rows, type, rows, at);
  if (rows.order && !resolvePath(walk.model, rows.rows, rows.order))
    walk.problems.push(`${at}: ${rows.rows} has no field ${rows.order} to order by`);
  if (rows.rank && !Object.hasOwn(rows.cells, rows.rank))
    walk.problems.push(`${at}: ranked by ${rows.rank}, not a cell`);
  walk.lines.push(
    `${at} <- ${target.plural}${rows.via ? ` of the ${walk.model.types[type]?.name ?? type}` : ""}`,
  );
  checkCells(walk, need.cells, rows.cells, rows.rows, `${at}[]`, undefined, rows.where);
}

function checkCells(
  walk: Walk,
  needs: Record<string, NeedNode>,
  sources: Record<string, Source>,
  type: string,
  at: string,
  each: EnumScope,
  where: Where,
) {
  for (const key of Object.keys(sources))
    if (!Object.hasOwn(needs, key)) walk.problems.push(`${at}.${key}: the component has no such input`);
  for (const [key, need] of Object.entries(needs))
    checkNode(walk, need, sources[key], type, `${at}.${key}`, each, where);
}

function checkNode(
  walk: Walk,
  need: NeedNode,
  source: Source | undefined,
  type: string,
  at: string,
  each: EnumScope,
  where: Where = undefined,
) {
  const name = at.replace(/^\./, "");
  if (source === undefined) {
    if (need.required) walk.problems.push(`${name}: required, no source`);
    return;
  }
  if (need.node === "scalar") {
    if (typeof source === "object" && !("per" in source) && ("sum" in source || "count" in source))
      checkFilter(walk, "sum" in source ? source.sum : source.count, type, source, name);
    const info = sourceInfo(walk.model, type, source, each, where);
    if (typeof info === "string") return walk.problems.push(`${name}: ${info}`);
    const wrong = misfits(need, info);
    if (wrong.length) walk.problems.push(`${name} <- ${info.says}: ${wrong.join("; ")}`);
    else walk.lines.push(`${name} <- ${info.says}`);
    return;
  }
  if (need.node === "list" || need.node === "grid") {
    if (typeof source === "object" && "fields" in source) {
      if (need.node === "grid") return walk.problems.push(`${name}: fields give a flat list`);
      const start = walk.problems.length;
      let required = 0;
      for (const path of source.fields) {
        const info = sourceInfo(walk.model, type, path, each, where);
        if (typeof info === "string") {
          walk.problems.push(`${name}: ${info}`);
          continue;
        }
        if (info.required) required += 1;
        const wrong = misfits({ ...need.item, required: false }, info);
        if (wrong.length) walk.problems.push(`${name} <- ${info.says}: ${wrong.join("; ")}`);
      }
      if (required < need.min || source.fields.length > need.max)
        walk.problems.push(
          `${name}: ${required} to ${source.fields.length} fields, needs ${need.min} to ${need.max}`,
        );
      if (walk.problems.length === start)
        walk.lines.push(`${name} <- [${source.fields.map((path) => `${type}.${path}`).join(", ")}]`);
      return;
    }
    const info = listInfo(walk.model, type, source, each);
    if (typeof info === "string") return walk.problems.push(`${name}: ${info}`);
    if (typeof source === "object" && ("list" in source || "per" in source))
      checkFilter(walk, "list" in source ? source.list : source.rows, type, source, name);
    if (need.node === "grid" && !(typeof source === "object" && "per" in source && source.split))
      return walk.problems.push(`${name}: a list of lists comes from a per source with split`);
    if (need.node === "list" && typeof source === "object" && "per" in source && source.split)
      return walk.problems.push(`${name}: a split per source gives lists of lists`);
    const wrong = misfits({ ...need.item, required: true }, info.item);
    if (wrong.length) walk.problems.push(`${name} <- ${info.says}: ${wrong.join("; ")}`);
    else walk.lines.push(`${name} <- ${info.says}`);
    return;
  }
  if (need.node === "object") {
    if (typeof source !== "object" || !("object" in source))
      return walk.problems.push(`${name}: a nested input is built with object`);
    walk.lines.push(`${name} <- built field by field`);
    return checkCells(walk, need.fields, source.object, type, name, each, where);
  }
  if (typeof source !== "object") return walk.problems.push(`${name}: needs rows, gets one field`);
  if ("per" in source) return walk.problems.push(`${name}: needs rows, gets a list per period`);
  if ("rows" in source) return checkRows(walk, need, source, type, name);
  if ("each" in source) {
    const found = listInfo(walk.model, source.on ?? type, { values: source.each }, each);
    if (typeof found === "string") return walk.problems.push(`${name}: ${found}`);
    const field = enumAt(walk.model, source.on ?? type, source.each);
    if (source.on) walk.types.add(source.on);
    walk.lines.push(`${name} <- one row per value of ${source.on ?? type}.${source.each}`);
    return checkCells(walk, need.cells, source.cells, type, `${name}[]`, field, undefined);
  }
  if ("group" in source) {
    const key = need.cells[source.key];
    const into = need.cells[source.into];
    if (!key || key.node !== "scalar" || !into || into.node !== "rows")
      return walk.problems.push(
        `${name}: groups need a key input ${source.key} and a rows input ${source.into}`,
      );
    const keySource: Source = source.keyAs === "word" ? { label: source.group } : source.group;
    walk.lines.push(`${name} <- ${source.of.rows} grouped by ${source.group}`);
    checkNode(walk, key, keySource, source.of.rows, `${name}[].${source.key}`, undefined);
    for (const extra of Object.keys(need.cells))
      if (extra !== source.key && extra !== source.into && need.cells[extra]!.required)
        walk.problems.push(`${name}[].${extra}: required, no source`);
    return checkRows(walk, into, source.of, type, `${name}[].${source.into}`);
  }
  walk.problems.push(`${name}: needs rows, gets one value`);
}

function enumAt(model: PackModel, type: string, path: string): EnumScope {
  const keys = path.split(".");
  let at = type;
  for (const key of keys.slice(0, -1)) {
    const field = model.types[at]?.fields[key];
    if (field?.kind !== "ref") return undefined;
    at = field.entity;
  }
  const field = model.types[at]?.fields[keys.at(-1)!];
  return field?.kind === "enum" ? field : undefined;
}

/** A job's record is shown, or points (one or two refs away) at a record that is: a booking starts from its class. */
function reaches(model: PackModel, type: string, shown: ReadonlySet<string>, hops = 2): boolean {
  if (shown.has(type)) return true;
  if (!hops) return false;
  return Object.values(model.types[type]?.fields ?? {}).some(
    (field) => field.kind === "ref" && reaches(model, field.entity, shown, hops - 1),
  );
}

function checkActions(walk: Walk, def: Definition, use: ComponentUse) {
  const declared = componentNeeds(def).actions.map(({ part, action }) => `${part}.${action}`);
  for (const key of Object.keys(use.actions))
    if (!declared.includes(key)) walk.problems.push(`action ${key}: the component declares no such action`);
  for (const key of declared) {
    const action = use.actions[key];
    if (!action) {
      walk.problems.push(`action ${key}: not mapped to a job, an input, opening, looks or a hidden control`);
      continue;
    }
    if ("job" in action || "input" in action) {
      const id = "job" in action ? action.job : action.input;
      const job = walk.model.jobs[id];
      if (!job) {
        walk.problems.push(`action ${key}: no job ${id}`);
        continue;
      }
      if (!use.roles.includes(job.role))
        walk.problems.push(
          `action ${key}: ${job.name} is a ${job.role}'s job, shown to ${use.roles.join(", ")}`,
        );
      if (!reaches(walk.model, job.on, walk.types))
        walk.problems.push(`action ${key}: ${job.name} acts on ${job.on}, which nothing shown here leads to`);
      walk.lines.push(`${key} -> ${"job" in action ? "job" : "input of"} ${id} (${job.name}, ${job.role})`);
    } else if ("open" in action) walk.lines.push(`${key} -> opens the record`);
    else if ("local" in action) walk.lines.push(`${key} -> looks only: ${action.local}`);
    else walk.lines.push(`${key} -> not drawn: ${action.hidden}`);
  }
}

/** One placement: every required input bound to a compatible field, every declared action accounted for. */
export function checkUse(model: PackModel, def: Definition, use: ComponentUse): UseReport {
  const identity = use.roles.map((role) => model.roles[role]?.identity).find(Boolean);
  const walk: Walk = { model, lines: [], problems: [], types: new Set([use.type]), identity };
  if (!model.types[use.type]) walk.problems.push(`no type ${use.type}`);
  for (const role of use.roles) if (!model.roles[role]) walk.problems.push(`no role ${role}`);
  const tree = needTree(def);
  const looks = lookAxes(def);
  // A list placement fills one of the component's lists with the type's own records (grouped or not).
  const listsType = (source: Source) =>
    typeof source === "object" &&
    (("rows" in source && source.rows === use.type && !source.via) ||
      ("group" in source && source.of.rows === use.type));
  if (
    use.shows === "list" &&
    !Object.entries(use.props).some(([name, source]) => tree[name]?.node === "rows" && listsType(source))
  )
    walk.problems.push(
      `a list of ${use.type} must fill one of the component's lists with ${use.type} records`,
    );
  for (const [name, source] of Object.entries(use.props))
    if (looks.has(name)) {
      if (typeof source !== "object" || !("fixed" in source))
        walk.problems.push(`${name}: a look is fixed, never read`);
      else walk.lines.push(`${name} = ${JSON.stringify(source.fixed)} (look)`);
    }
  const sources = Object.fromEntries(Object.entries(use.props).filter(([name]) => !looks.has(name)));
  checkCells(walk, tree, sources, use.type, "", undefined, use.shows === "one" ? use.where : undefined);
  checkActions(walk, def, use);
  return {
    component: use.component,
    roles: use.roles,
    shows: use.shows,
    type: use.type,
    lines: walk.lines,
    problems: walk.problems,
  };
}
