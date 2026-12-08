import type { Definition } from "../probes";
import {
  modelFieldSchema,
  packModelSchema,
  type ModelField,
  type PackModel,
  type Source,
} from "./model-schema";
import {
  caseField,
  clockSlots,
  dayGap,
  inSamplePeriod,
  sampleCaseOf,
  withinDays,
  type SampleFixture,
} from "./sample-records";
import { checkUse, type ModelReport } from "./satisfy";

function fieldProblems(
  model: PackModel,
  at: string,
  field: ModelField,
  fields: Record<string, ModelField>,
): string[] {
  const out: string[] = [];
  if (field.kind === "text" && field.sample.pool.some((text) => [...text].length > field.max))
    out.push(`${at}: a sample is longer than ${field.max}`);
  if (field.kind === "number" || field.kind === "integer" || field.kind === "money") {
    if (field.min > field.max) out.push(`${at}: min above max`);
    if (field.sample.min < field.min || field.sample.max > field.max)
      out.push(`${at}: samples outside the range`);
    if (
      field.sample.values?.some(
        (value) => value !== null && (value < field.sample.min || value > field.sample.max),
      )
    )
      out.push(`${at}: a listed sample is outside its range`);
    if (field.required && field.sample.values?.includes(null))
      out.push(`${at}: required, and a listed sample is empty`);
    const above = field.sample.above === undefined ? undefined : fields[field.sample.above];
    if (field.sample.above !== undefined && !["number", "integer", "money"].includes(above?.kind ?? ""))
      out.push(`${at}: above ${field.sample.above}, not a number`);
  }
  if (field.kind === "enum") {
    const values = field.values.map(({ value }) => value);
    for (const value of [...field.final, ...(field.sample?.pool ?? [])])
      if (!values.includes(value)) out.push(`${at}: ${value} is not a value`);
  }
  if ((field.kind === "date" || field.kind === "instant") && field.sample.after) {
    const after = fields[field.sample.after];
    if (after?.kind !== "date" && after?.kind !== "instant")
      out.push(`${at}: after ${field.sample.after}, not a date`);
  }
  if (field.kind === "date" || field.kind === "instant") {
    const { period, previousWeek, after, days, values } = field.sample;
    if (previousWeek && period !== "week") out.push(`${at}: previousWeek needs a week period`);
    if (period) {
      const [min, max] = period === "week" ? [-366, 6] : [0, 30];
      if (after) out.push(`${at}: a calendar period starts from today, not another field`);
      if (days[0] < min || days[1] > max || days[0] > days[1])
        out.push(`${at}: calendar offsets must be in order and between ${min} and ${max}`);
      if (values?.some((offset) => offset < days[0] || offset > days[1]))
        out.push(`${at}: a listed calendar offset is outside its days`);
    }
  }
  if (field.kind === "ref" && !model.types[field.entity]) out.push(`${at}: no type ${field.entity}`);
  if (field.kind === "ref" && field.required && at.startsWith(`${field.entity}.`))
    out.push(`${at}: a ref to its own type is empty on the first record, so it is optional`);
  if (field.kind === "ref" && field.sample?.earlier) {
    const later = fields[field.sample.earlier];
    if (later?.kind !== "ref" || later.entity !== field.entity)
      out.push(`${at}: earlier than ${field.sample.earlier}, not a ref to ${field.entity}`);
  }
  for (const [n, entry] of (field.cases ?? []).entries()) {
    const where = `${at}: case ${n + 1}`;
    for (const [key, allowed] of Object.entries(entry.when)) {
      const leader = fields[key];
      if (!leader) out.push(`${where}: no field ${key}`);
      else if (leader.kind === "enum") {
        for (const value of allowed)
          if (!leader.values.some((choice) => choice.value === value))
            out.push(`${where}: ${value} is not a value of ${key}`);
      } else if (allowed.some((value) => value !== "set" && value !== "empty"))
        out.push(`${where}: ${key} is not a choice, so set or empty`);
    }
    if (entry.empty && field.required) out.push(`${where}: empty, but the field is required`);
    if (entry.sample) {
      const merged = modelFieldSchema.safeParse({
        ...field,
        cases: undefined,
        sample: { ...field.sample, ...entry.sample },
      });
      if (!merged.success) out.push(`${where}: its sample is not a ${field.kind} sample`);
      else out.push(...fieldProblems(model, where, merged.data, fields));
    }
    if (entry.parent) {
      const parent = field.kind === "ref" ? model.types[field.entity]?.fields[entry.parent.field] : undefined;
      if (parent?.kind !== "date" && parent?.kind !== "instant")
        out.push(`${where}: its parent has no date ${entry.parent.field}`);
    }
  }
  return out;
}

/** The types a placement shows: its own, the rows, lists and sums it reads, and every type a field path reaches
 * through refs (a participation's challenge title shows the challenge). */
function shownTypes(model: PackModel, type: string, props: Readonly<Record<string, Source>>): Set<string> {
  const out = new Set<string>([type]);
  const visit = (source: Source, at: string) => {
    if (typeof source === "string") {
      let here = at;
      for (const key of source.split(".").slice(0, -1)) {
        const field = model.types[here]?.fields[key];
        if (field?.kind !== "ref") return;
        here = field.entity;
        out.add(here);
      }
      return;
    }
    for (const key of ["label", "map", "index", "one", "month"] as const) {
      const path = (source as Record<string, unknown>)[key];
      if (typeof path === "string") visit(path, at);
    }
    if ("join" in source) source.join.forEach((part) => visit(part, at));
    if ("fields" in source) source.fields.forEach((part) => visit(part, at));
    if ("object" in source) Object.values(source.object).forEach((inner) => visit(inner, at));
    if ("each" in source && source.on) out.add(source.on);
    if ("each" in source) Object.values(source.cells).forEach((inner) => visit(inner, at));
    const inner =
      "per" in source
        ? source.rows
        : "list" in source
          ? source.list
          : "sum" in source
            ? source.sum
            : "tally" in source
              ? source.tally
              : "count" in source
                ? source.count
                : "rows" in source
                  ? source.rows
                  : undefined;
    if (inner) out.add(inner);
    if ("list" in source) visit(source.value, source.list);
    if ("sum" in source && !("per" in source)) visit(source.field, source.sum);
    if ("rows" in source && "cells" in source)
      Object.values(source.cells).forEach((cell) => visit(cell, source.rows));
    if ("group" in source) {
      out.add(source.of.rows);
      Object.values(source.of.cells).forEach((cell) => visit(cell, source.of.rows));
    }
  };
  Object.values(props).forEach((source) => visit(source, type));
  return out;
}

/** The whole model against the pack's components: the schema, each type and job, and every placement. */
export function checkModel(
  model: PackModel,
  components: Readonly<Record<string, Definition>>,
  packOf: Readonly<Record<string, string>>,
): ModelReport {
  const problems: string[] = [];
  const parsed = packModelSchema.safeParse(model);
  if (!parsed.success)
    problems.push(...parsed.error.issues.map((i) => `model.${i.path.join(".")}: ${i.message}`));
  for (const [id, type] of Object.entries(model.types)) {
    // A record named by the record it points at (a booking by its client) has a reference as its title.
    if (type.fields[type.title]?.kind !== "text" && type.fields[type.title]?.kind !== "ref")
      problems.push(`${id}: its title ${type.title} is not a text field or a reference`);
    for (const [key, field] of Object.entries(type.fields))
      problems.push(...fieldProblems(model, `${id}.${key}`, field, type.fields));
  }
  for (const [id, role] of Object.entries(model.roles))
    if (role.identity && !model.types[role.identity])
      problems.push(`role ${id}: no identity type ${role.identity}`);
  for (const [id, host] of Object.entries(model.hosts ?? {})) {
    const kind =
      typeof host.sample === "number"
        ? Number.isInteger(host.sample)
          ? "integer"
          : "number"
        : typeof host.sample;
    const fits =
      kind === host.kind ||
      (kind === "integer" && host.kind === "number") ||
      (kind === "string" && !["number", "integer", "boolean"].includes(host.kind));
    if (!fits) problems.push(`host ${id}: its sample is not a ${host.kind}`);
  }
  for (const [id, job] of Object.entries(model.jobs)) {
    const type = model.types[job.on];
    if (!model.roles[job.role]) problems.push(`job ${id}: no role ${job.role}`);
    if (!type) {
      problems.push(`job ${id}: no type ${job.on}`);
      continue;
    }
    const status = job.status && type.fields[job.status.field];
    if (
      job.status &&
      (status?.kind !== "enum" ||
        ![job.status.to, ...(job.status.from ?? [])].every((v) =>
          status.values.some(({ value }) => value === v),
        ))
    )
      problems.push(`job ${id}: status ${job.status.field} -> ${job.status.to} is not a choice of ${job.on}`);
    // A day guard reads a date through the record's references.
    if (job.day) {
      let holder: string | undefined = job.on;
      let last: { kind: string } | undefined;
      for (const step of job.day.field.split(".")) {
        const field: { kind: string; entity?: string } | undefined = holder ? model.types[holder]?.fields[step] : undefined;
        last = field;
        holder = field?.kind === "ref" ? field.entity : undefined;
      }
      if (last?.kind !== "date" && last?.kind !== "instant")
        problems.push(`job ${id}: its day ${job.day.field} is not a date of ${job.on}`);
      if (job.day.from > job.day.to) problems.push(`job ${id}: its day runs from ${job.day.from} past ${job.day.to}`);
    }
    for (const key of [...(job.sets ?? []), ...(job.repeats ? [job.repeats.interval, job.repeats.last] : [])])
      if (!type.fields[key]) problems.push(`job ${id}: ${job.on} has no field ${key}`);
  }
  const members = Object.keys(packOf).filter((id) => packOf[id] === model.pack);
  for (const id of members) {
    const placed = model.uses.some(({ component }) => component === id);
    if (placed && model.leaves[id]) problems.push(`${id}: both placed and left out`);
    if (!placed && !model.leaves[id]) problems.push(`${id}: neither placed nor left out with a reason`);
  }
  for (const id of Object.keys(model.leaves))
    if (!members.includes(id)) problems.push(`${id}: left out, but not a ${model.pack} component`);
  const uses = model.uses.map((use) => {
    const def = components[use.component];
    if (!def || packOf[use.component] !== model.pack)
      return {
        component: use.component,
        roles: use.roles,
        shows: use.shows,
        type: use.type,
        lines: [],
        problems: [`not a ${model.pack} component`],
      };
    return checkUse(model, def, use);
  });
  const jobs: Record<string, string[]> = Object.fromEntries(Object.keys(model.jobs).map((id) => [id, []]));
  for (const use of model.uses)
    for (const [key, action] of Object.entries(use.actions))
      if ("job" in action) jobs[action.job]?.push(`${use.component} ${key} (${use.roles.join(", ")})`);
  for (const [id, by] of Object.entries(jobs))
    if (!by.length && !model.jobs[id]!.form) problems.push(`job ${id}: no component action performs it`);
  // A person a role signs in as is shown wherever a record names them (a booking's client), and is the role's own.
  const shown = new Set([
    ...model.uses.flatMap((use) => [...shownTypes(model, use.type, use.props)]),
    ...Object.values(model.roles).flatMap(({ identity }) => (identity ? [identity] : [])),
  ]);
  for (const id of Object.keys(model.types))
    if (!shown.has(id)) problems.push(`${id}: no component shows it`);
  return { pack: model.pack, uses, problems, jobs };
}

/** Every sample record obeys its field and sample rule (ranges, the right side of today, pools, refs, variety). */
export function checkRecords(model: PackModel, fixture: SampleFixture): string[] {
  const out: string[] = [];
  for (const [typeId, type] of Object.entries(model.types)) {
    const records = fixture.records[typeId] ?? [];
    if (records.length !== type.count)
      out.push(`${typeId}: ${records.length} records, the model says ${type.count}`);
    for (const record of records)
      for (const [key, declared] of Object.entries(type.fields)) {
        const value = record.values[key];
        const at = `${record.id}.${key}`;
        // The rule of the record's state, when one of the field's cases matches it.
        const matched = sampleCaseOf(declared, record.values);
        const field = caseField(declared, record.values);
        if (matched?.empty && value !== null && value !== undefined)
          out.push(`${at}: its state leaves it empty`);
        if (value === null || value === undefined) {
          if (field.required) out.push(`${at}: required and empty`);
          continue;
        }
        if (field.kind === "ref" && field.entity === typeId) {
          const own = records.findIndex(({ id }) => id === record.id);
          if (records.findIndex(({ id }) => id === value) >= own)
            out.push(`${at}: points at itself or a later record`);
        }
        if (field.kind === "ref" && field.sample?.earlier) {
          const all = fixture.records[field.entity] ?? [];
          const later = record.values[field.sample.earlier];
          if (all.findIndex(({ id }) => id === value) >= all.findIndex(({ id }) => id === later))
            out.push(`${at}: not before ${field.sample.earlier}`);
        }
        if (field.kind === "ref" && matched?.parent) {
          const parent = fixture.records[field.entity]?.find(({ id }) => id === value);
          if (parent && !withinDays(parent.values[matched.parent.field], matched.parent.days, fixture.today))
            out.push(
              `${at}: its state needs ${field.entity}.${matched.parent.field} ${matched.parent.days.join(" to ")} days from today`,
            );
        }
        if (field.kind === "text" || field.kind === "photo" || field.kind === "boolean") {
          if (!(field.sample.pool as readonly unknown[]).includes(value))
            out.push(`${at}: not from its pool`);
        } else if (field.kind === "number" || field.kind === "integer" || field.kind === "money") {
          if (typeof value !== "number" || value < field.sample.min || value > field.sample.max)
            out.push(`${at}: outside its range`);
          if (field.kind !== "number" && !Number.isInteger(value)) out.push(`${at}: not whole`);
          const floor = field.sample.above === undefined ? undefined : record.values[field.sample.above];
          if (typeof floor === "number" && typeof value === "number" && value <= floor)
            out.push(`${at}: not above ${field.sample.above}`);
        } else if (field.kind === "enum") {
          if (!field.values.some((entry) => entry.value === value)) out.push(`${at}: not a value`);
        } else if (field.kind === "ref") {
          if (!fixture.records[field.entity]?.some(({ id }) => id === value))
            out.push(`${at}: points nowhere`);
        } else if (field.kind === "time") {
          if (!clockSlots(field.sample).includes(String(value))) out.push(`${at}: outside its hours`);
        } else if (field.sample.period) {
          if (!inSamplePeriod(field.sample, fixture.today, String(value).slice(0, 10)))
            out.push(`${at}: outside its sampled ${field.sample.period} days`);
        } else {
          const after = field.sample.after ? record.values[field.sample.after] : undefined;
          const base = typeof after === "string" ? after.slice(0, 10) : fixture.today;
          const gap = dayGap(base, String(value).slice(0, 10));
          if ((gap - field.sample.days[0]) % (field.sample.dayStep ?? 1) !== 0)
            out.push(`${at}: ${gap} days is off its step of ${field.sample.dayStep}`);
          if (gap < field.sample.days[0] || gap > field.sample.days[1])
            out.push(
              `${at}: ${gap} days from ${field.sample.after ?? "today"}, the rule says ${field.sample.days.join(" to ")}`,
            );
        }
      }
    const titles = records.map(({ values }) => values[type.title]);
    if (
      type.fields[type.title]?.kind === "text" &&
      new Set(titles).size <
      Math.min(
        records.length,
        (type.fields[type.title] as { sample: { pool: unknown[] } }).sample.pool.length,
      )
    )
      out.push(`${typeId}: titles repeat while the pool has more`);
    for (const [key, field] of Object.entries(type.fields))
      if (
        (field.kind === "time" || field.kind === "instant") &&
        records.length >= 3 &&
        new Set(records.map(({ values }) => values[key])).size < 2
      )
        out.push(`${typeId}.${key}: every record has the same time`);
    for (const [key, field] of Object.entries(type.fields)) {
      if (field.kind !== "ref" || !field.sample?.every) continue;
      const parents = fixture.records[field.entity] ?? [];
      if (records.length < parents.length) continue;
      for (const parent of parents)
        if (!records.some(({ values }) => values[key] === parent.id))
          out.push(
            `${typeId}.${key}: nothing points at ${parent.id}, the rule says every ${field.entity} has one`,
          );
    }
    for (const [key, field] of Object.entries(type.fields)) {
      if (field.kind !== "ref" || !field.sample?.counts) continue;
      const parents = fixture.records[field.entity] ?? [];
      field.sample.counts.slice(0, parents.length).forEach((count, k) => {
        const have = records.filter(({ values }) => values[key] === parents[k]!.id).length;
        if (have < count)
          out.push(`${typeId}.${key}: ${have} records point at ${parents[k]!.id}, the rule says ${count}`);
      });
    }
  }
  return out;
}
