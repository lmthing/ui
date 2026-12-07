import { promoteList, type ListShape } from "./promote-list";
import { promoteSummary } from "./promote-summary";

/** Where a promoted part goes: a domain pack, or the core when every app needs it (trial parts plan, decision 8). */
export type PromoteTarget = { id: string; pack: string | "core" };
/** The texts the promotion adds that the trial had none of: a pick naming catalog components and a near miss. */
export type PromoteTexts = {
  words: string;
  purpose: string;
  pick: string;
  near: { need: string; expect: string };
};

const quote = (text: string) => JSON.stringify(text);

/** The import prefix from the component's folder to `src/` (`src/components/` and `src/trial/` are one level down). */
export function srcPrefix(pack: string) {
  return pack === "core" ? ".." : "../../..";
}

/** The component file's path inside `packages/ui/src`. */
export function componentPath({ id, pack }: PromoteTarget) {
  return pack === "core" ? `components/${id}.tsx` : `packs/${pack}/components/${id}.tsx`;
}

function replaceOnce(source: string, find: RegExp, replace: string, what: string) {
  if (!find.test(source)) throw new Error(`The trial source has no ${what}.`);
  return source.replace(find, replace);
}

/**
 * The trial source as an ordinary catalog component (ui plan 4.2): the same meta, props, examples and view
 * under the catalog id, with purpose, pick and write hints from its generated prompt module, a fallback (its
 * first example's values, written out) and probes (the person's words chosen and written, and the near miss). The trial's own text
 * shape is fixed by the trial template and the purity check, so these edits are exact or fail. The list shape the
 * slow lane read off the trial's line makes it a catalog list (`promote-list.ts`) or summary (`promote-summary.ts`),
 * so screen writers can be offered it.
 */
export function promoteSource(
  source: string,
  trialId: string,
  target: PromoteTarget,
  texts: PromoteTexts,
  example: Record<string, unknown>,
  shape: ListShape,
) {
  const prefix = srcPrefix(target.pack);
  let out = source
    .replace(/from "\.\.\/catalog"/gu, `from "${prefix}/catalog"`)
    .replace(/from "\.\.\/kit"/gu, `from "${prefix}/kit"`);
  out = replaceOnce(
    out,
    /import \{([^}]*)\} from "(\.\.\/)+catalog";/u,
    `import {$1, detailOf, itemsOf, placeholderTitle, probesFor, thingOf, titleOf, type FallbackInput, type Probe } from "${prefix}/catalog";\nimport { prompt } from "${prefix}/entry/prompt-${target.id}.generated";`,
    "catalog import",
  );
  out = replaceOnce(
    out,
    new RegExp(`(\\n\\s*)id: "${trialId}",`, "u"),
    `$1id: ${quote(target.id)},${target.pack === "core" ? "" : '$1status: "ready",'}$1purpose: prompt.purpose,$1pick: prompt.pick,$1writeHints: prompt.writeHints,`,
    "meta id",
  );
  out = replaceOnce(
    out,
    /as const satisfies Omit<Meta, "purpose" \| "pick">;/u,
    "as const satisfies Meta;",
    "meta type",
  );
  out = replaceOnce(
    out,
    new RegExp(`export function ${trialId}\\(`, "u"),
    `export function ${target.id}(`,
    "view",
  );
  out = shape.summary
    ? promoteSummary(out, { ...shape, summary: shape.summary })
    : promoteList(out, target.id, shape).source;
  // A list whose rows open their record (T5) reads like List: a first example with linked rows, and a read
  // probe that opens the first row by its address.
  const rows = shape.summary ? undefined : (example[shape.key] as Record<string, unknown>[] | undefined);
  const first = rows?.[0];
  const name = first && Object.values(first).find((value) => typeof value === "string");
  const read = rows && typeof name === "string";
  if (read) {
    const linked = { ...example, [shape.key]: rows.map((row) => ({ ...row, goto: "details" })) };
    out = replaceOnce(
      out,
      /export const examples = \[/u,
      `export const examples = [\n  ${JSON.stringify(linked)},`,
      "examples",
    );
  }
  const tail = [
    "",
    // Written out, not read from `examples`: the browser catalog drops examples but keeps the fallback.
    ...(rows?.length ? castFallback(example, shape.key, rows) : exampleFallback(example)),
    "",
    `const { choose, write${read ? ", read" : ""} } = probesFor(${quote(target.id)});`,
    "export const probes = [",
    `  choose(${quote(texts.words)}),`,
    `  choose(${quote(texts.near.need)}, ${quote(texts.near.expect)}),`,
    `  write(${quote(texts.words)}),`,
    ...(read ? [`  read(${quote(`Open ${name as string}`)}, { address: "p1/r1", action: "press" }),`] : []),
    "] satisfies Probe[];",
    "",
  ].join("\n");
  return `${out.trimEnd()}\n${tail}`;
}

/** A fallback that is the first example's values (a summary, or a list with no rows in its example). */
function exampleFallback(example: Record<string, unknown>) {
  return [
    "/** A first draw for an empty cast: the first example's values (promoted from a trial part). */",
    "export function fallback(_input: FallbackInput): z.input<typeof props> {",
    `  return ${JSON.stringify(example)};`,
    "}",
  ];
}

/**
 * A list's fallback drawn from the cast like the pack's own components (T8: a promotion into a pack whose tests ask
 * every component to show the cast's records, else placeholder titles): each example row keeps its other values,
 * its first text cell takes a record's title and its second a record's detail, each cut to the cell's own limit.
 */
function castFallback(example: Record<string, unknown>, key: string, rows: Record<string, unknown>[]) {
  const texts = Object.keys(rows[0]!).filter((cell) => cell !== "goto" && typeof rows[0]![cell] === "string");
  const [title, detail] = texts;
  if (!title) return exampleFallback(example);
  return [
    "/** The most characters a text cell of the list takes (its `text(max)`), through optional wrappers. */",
    "function cellMax(schema: z.ZodType | undefined, otherwise: number): number {",
    "  const max = (schema?.meta() as { max?: number } | undefined)?.max;",
    "  if (max) return max;",
    '  return schema && "unwrap" in schema && typeof schema.unwrap === "function"',
    "    ? cellMax(schema.unwrap() as z.ZodType, otherwise)",
    "    : otherwise;",
    "}",
    "",
    "/** A first draw: the cast's records in the first example's rows (titles, details), else placeholder titles. */",
    "export function fallback({ cast, lang }: FallbackInput): z.input<typeof props> {",
    `  const example = ${JSON.stringify(example)};`,
    `  const shown = example[${quote(key)}];`,
    `  const cells = (props.shape[${quote(key)}] as unknown as z.ZodArray<z.ZodObject>).element.shape;`,
    "  const type = thingOf(cast);",
    "  const items = itemsOf(cast, shown.length, type?.type);",
    "  return {",
    "    ...example,",
    `    [${quote(key)}]: shown.map((row, i) => {`,
    "      const item = items[i];",
    "      return {",
    "        ...row,",
    `        ${quote(title)}: (item && titleOf(item, cellMax(cells[${quote(title)}], 20), type)) ?? placeholderTitle(i, lang),`,
    ...(detail
      ? [
          `        ...(item && detailOf(item, cellMax(cells[${quote(detail)}], 20), type)`,
          `          ? { ${quote(detail)}: detailOf(item, cellMax(cells[${quote(detail)}], 20), type)! }`,
          "          : {}),",
        ]
      : []),
    "      };",
    "    }),",
    "  };",
    "}",
  ];
}

/**
 * The trial's prompt file with the promotion's purpose (at most 16 words, ui plan 4.10) and pick (which names
 * catalog components, never kit pieces). The writer bullets stay as checked in the slow lane.
 */
export function promotePrompt(prompt: string, texts: Pick<PromoteTexts, "purpose" | "pick">) {
  const purposed = replaceOnce(
    prompt,
    /## Purpose\n\n[\s\S]*?(?=\n## |$)/u,
    `## Purpose\n\n${texts.purpose.trim()}\n`,
    "Purpose section",
  );
  return replaceOnce(
    purposed,
    /## Pick\n\n[\s\S]*?(?=\n## |$)/u,
    `## Pick\n\n${texts.pick.trim()}\n`,
    "Pick section",
  );
}

/** The pack's worked example with one line drawing the promoted component from its first example. */
export function exampleLine(id: string, example: Record<string, unknown>, taken: readonly string[]) {
  const stem = id.replace(/[^A-Z]/gu, "").toLowerCase() || "p";
  let n = 1;
  while (taken.includes(`${stem}${n}`)) n++;
  return JSON.stringify({ id: `${stem}${n}`, c: id, ...example });
}

/** The pack door's `example` string literal for the given JSON Lines text (single quotes, escaped). */
export function exampleLiteral(jsonl: string) {
  return `'${jsonl.replace(/\\/gu, "\\\\").replace(/'/gu, "\\'").replace(/\n/gu, "\\n")}'`;
}

/** Append one id to a `const ids = [...]` list (the pack test's component list). */
export function appendId(test: string, id: string) {
  // The list ends at its own `]`, on its line or the next (`] as const;` too): ids are plain strings, so no `]`
  // inside. T8, live: a one-line `[...] as const;` list made the old pattern run on to a later `];`.
  const find = /(const ids = \[[^\]]*?),?(\s*\])/u;
  if (!find.test(test)) throw new Error("The trial source has no ids list.");
  return test.replace(find, (_, items: string, close: string) =>
    close.includes("\n") ? `${items},\n  ${quote(id)},${close}` : `${items}, ${quote(id)}${close}`,
  );
}

/**
 * The pack's own tests that count or list its components by hand, edited for one more: the id list, the door
 * import and the listed views (pack test), the component count (contracts test). A read probe is required only
 * of a component with actions (ui plan 4.13: "one write and read when actionable"); a looks-only part has none.
 * Each edit applies only where its exact text is found; the ui checks that run after say what is left.
 */
export function packTestEdits(test: string, id: string) {
  let out = test;
  if (/const ids = \[/u.test(out)) out = appendId(out, id);
  out = out.replace(/(\n)(\} from "\.\.";)/u, `$1  ${id},\n$2`);
  out = out.replace(/(\[\s*[A-Z]\w*(?:,\s*[A-Z]\w*)*),?(\s*\]\.map\(\s*\(def\))/u, `$1, ${id}$2`);
  out = out.replace(
    /expect\(defs\)\.toHaveLength\((\d+)\);/u,
    (_, n: string) => `expect(defs).toHaveLength(${Number(n) + 1});`,
  );
  return out.replace(
    'expect(probes.some((probe) => probe.kind === "read")).toBe(true);',
    'if (def.meta.actions) expect(probes.some((probe) => probe.kind === "read")).toBe(true);',
  );
}

/** README limit (ui rules: at most 20 lines per folder README). */
const readmeLines = 20;

/**
 * Add `- \`<file>\`` after the last listed component file in a README; when that would pass the README limit,
 * the file list becomes one line. A README that lists files on one `components/` line gets the file appended.
 */
export function listFile(readme: string, file: string) {
  const lines = readme.split("\n");
  const listed = (line: string) => /^- `[A-Z]\w*\.tsx`$/u.test(line);
  const last = lines.map(listed).lastIndexOf(true);
  if (last < 0) return readme.replace(/(components\/`: [^\n]*)/u, `$1 \`${file}\``);
  lines.splice(last + 1, 0, `- \`${file}\``);
  if (lines.filter((line, index) => index < lines.length - 1 || line !== "").length <= readmeLines)
    return lines.join("\n");
  const first = lines.findIndex(listed);
  const files = lines.filter(listed).map((line) => line.slice(2));
  return [
    ...lines.slice(0, first),
    `- ${files.join(" ")}`,
    ...lines.slice(first).filter((line) => !listed(line)),
  ].join("\n");
}

/**
 * The pack door's `example` declaration replaced whole, in any of the forms packs write it: one quoted string, a
 * template string, or an array of lines joined (T8, live: the inventory pack's array form was left unchanged, so its
 * test comparing the door with `example.jsonl` failed after a promotion).
 */
export function exampleDoor(door: string, declaration: string) {
  const forms = [
    /export const example =\s*'(?:[^'\\]|\\.)*';/u,
    /export const example =\s*`(?:[^`\\]|\\.)*`;/u,
    /export const example = \[[\s\S]*?\n\]\.join\((?:"[^"]*"|'[^']*')\);/u,
  ];
  const form = forms.find((pattern) => pattern.test(door));
  if (!form) throw new Error("The pack door has no example declaration this script can replace.");
  return door.replace(form, () => declaration);
}

/** Why a promoted trial part is in its pack but not placed from the pack's model (its `leaves` entry). */
export const promotedLeaveReason =
  "A promoted trial part: screen writers are offered it over any records, it is not placed from this model.";

/**
 * A pack model that lists every pack component as placed or left out with a reason (packs bring their own records and
 * jobs) gets the promoted part in `leaves`: it draws records the slow lane bound, not a model use. Both forms the
 * models write (`leaves: {}` and an open object) are handled; a model without `leaves` is left alone.
 */
export function modelLeave(model: string, id: string, reason = promotedLeaveReason) {
  const entry = `    ${id}: ${quote(reason)},`;
  if (/\n {2}leaves: \{\},/u.test(model))
    return model.replace(/\n {2}leaves: \{\},/u, () => `\n  leaves: {\n${entry}\n  },`);
  if (/\n {2}leaves: \{\n/u.test(model))
    return model.replace(/\n {2}leaves: \{\n/u, () => `\n  leaves: {\n${entry}\n`);
  return model;
}

/**
 * The pack model's printed report (`test/pack-models/reports/<pack>.txt`, a file snapshot) with the promoted part's
 * left-out line where `modelReportLines` prints it: first of the left-out lines, which follow the placed uses.
 */
export function reportLeave(report: string, id: string, reason = promotedLeaveReason) {
  const line = `## ${id}: left out (${reason})\n`;
  const at = report.search(/^## [^\n]*: left out \(|^## jobs$/mu);
  return at < 0 ? report : `${report.slice(0, at)}${line}${report.slice(at)}`;
}
