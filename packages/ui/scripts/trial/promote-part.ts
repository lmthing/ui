import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL, URL } from "node:url";
import { z } from "zod";
import { partData } from "./build-part";
import {
  componentPath,
  exampleDoor,
  exampleLine,
  exampleLiteral,
  listFile,
  modelLeave,
  reportLeave,
  packTestEdits,
  promotePrompt,
  promoteSource,
  type PromoteTarget,
  type PromoteTexts,
} from "./promote-source";
import type { ListShape } from "./promote-list";

const pkg = fileURLToPath(new URL("../../", import.meta.url));
const src = join(pkg, "src");

const textsSchema = z.strictObject({
  words: z.string().min(1).max(600),
  purpose: z
    .string()
    .min(1)
    .max(160)
    .refine((text) => text.trim().split(/\s+/u).length <= 16, "purpose: at most 16 words"),
  pick: z.string().min(1).max(400),
  near: z.strictObject({
    need: z.string().min(1).max(300),
    expect: z.string().regex(/^[A-Z][A-Za-z0-9]*$/u),
  }),
});

/** The list shape the slow lane read off the trial's placed line (`trials judge`, stage binds); other keys say where it came from. */
const shapeSchema = z.object({
  key: z.string().regex(/^[a-z][A-Za-z0-9_]*$/u),
  defaults: z.record(z.string().regex(/^[a-z][A-Za-z0-9_]*$/u), z.json()),
  summary: z.enum(["count", "total", "status"]).optional(),
});

/** The view and contract test every promoted component starts with (the pack's own test folder). */
function contractTest(target: PromoteTarget, part: string, file: string) {
  const render = relative(dirname(file), join(pkg, "test/render")).replaceAll("\\", "/");
  return `import { describe, expect, it } from "vitest";
import { components, createRegistry, packReady, type ThemeChoice } from "@lmthing/ui/catalog";
import { elementAt, renderInstance } from "${render}";

const { props, meta, examples, fallback, probes } = components.${target.id};
const themes = (["light", "dark"] as const).map(
  (mode) => ({ preset: "calm", mode, accent: "moss" }) satisfies ThemeChoice,
);

// Promoted from the trial part \`${part}\` (trial parts plan, T4).
describe("${target.id} contract", () => {
  it.each(examples)("accepts a real example", (example) => {
    expect(props.safeParse(example).success).toBe(true);
  });
  it("draws every example with its root part in light and dark", () => {
    for (const theme of themes)
      for (const example of examples)
        expect(elementAt(renderInstance("${target.id}", example, "filled", theme), "home/c1/root")).toBeDefined();
  });
  it("keeps a valid fallback, a phone tier and probes for itself and a near miss", () => {
    expect(props.safeParse(fallback({ cast: { things: [], items: [] } })).success).toBe(true);
    expect(meta.tier).toBe("phone");
    expect(probes.filter((probe) => probe.kind === "choose")).toHaveLength(2);
    expect(probes).toContainEqual(expect.objectContaining({ kind: "write", expect: "${target.id}" }));
  });${
    target.pack === "core"
      ? ""
      : `
  it("is in a live registry exactly when ${target.pack} is ready", () => {
    expect(createRegistry({ packs: ["${target.pack}"] }).ids.includes("${target.id}")).toBe(packReady("${target.pack}"));
  });`
  }
});
`;
}

async function edit(path: string, change: (text: string) => string) {
  await writeFile(path, change(await readFile(path, "utf8")));
}

/** Wire a pack component into its pack: worked example (file and door), the pack test's id list, READMEs. */
async function wirePack(target: PromoteTarget, example: Record<string, unknown>) {
  const root = join(src, "packs", target.pack);
  const jsonlPath = join(root, "example.jsonl");
  const jsonl = await readFile(jsonlPath, "utf8");
  const taken = jsonl
    .trim()
    .split("\n")
    .map((line) => (JSON.parse(line) as { id: string }).id);
  const next = `${jsonl.trimEnd()}\n${exampleLine(target.id, example, taken)}\n`;
  await writeFile(jsonlPath, next);
  await edit(join(root, "index.ts"), (door) =>
    exampleDoor(door, `export const example =\n  ${exampleLiteral(next)};`),
  );
  for (const name of ["pack.test.ts", "contracts.test.ts"])
    await edit(join(root, "tests", name), (test) => packTestEdits(test, target.id)).catch(() => undefined);
  // A pack with a model lists every component as placed or left out (packs bring their own records and jobs).
  if (
    await readFile(join(root, "model.ts"), "utf8").then(
      (text) => /\n {2}leaves: \{/u.test(text),
      () => false,
    )
  ) {
    await edit(join(root, "model.ts"), (model) => modelLeave(model, target.id));
    await edit(join(src, "..", "test", "pack-models", "reports", `${target.pack}.txt`), (report) =>
      reportLeave(report, target.id),
    ).catch(() => undefined);
  }
  await edit(join(root, "components/README.md"), (readme) => listFile(readme, `${target.id}.tsx`));
  await edit(join(root, "README.md"), (readme) => listFile(readme, `${target.id}.tsx`));
}

/**
 * Promote a trial part (trial parts plan, decisions 6 and 8): `src/trial/<TrialId>.tsx` and its prompt become
 * `<target>/<Id>.tsx` and `<Id>.prompt.md`, an ordinary catalog component with probes and a contract test, wired
 * into its pack's worked example, test list and READMEs. The trial files are removed. Nothing is committed here.
 */
export async function promotePart(
  trialFile: string,
  part: string,
  target: PromoteTarget,
  texts: PromoteTexts,
  shape: ListShape,
) {
  const trialId = basename(trialFile, ".tsx");
  const source = await readFile(trialFile, "utf8");
  const prompt = await readFile(trialFile.replace(/\.tsx$/u, ".prompt.md"), "utf8");
  const file = join(src, componentPath(target));
  await mkdir(dirname(file), { recursive: true });

  await writeFile(file.replace(/\.tsx$/u, ".prompt.md"), promotePrompt(prompt, texts));
  const example = (
    (await partData(trialFile, source)).examples as Record<string, unknown>[] | undefined
  )?.[0];
  if (!example) throw new Error(`${trialFile} has no first example.`);
  await writeFile(file, promoteSource(source, trialId, target, texts, example, shape));
  const tests =
    target.pack === "core"
      ? join(pkg, "test/components")
      : join(src, "packs", target.pack, "tests/components");
  const test = join(tests, `${target.id}.test.ts`);
  await mkdir(tests, { recursive: true });
  await writeFile(test, contractTest(target, part, test));
  if (target.pack !== "core") await wirePack(target, example);
  await rm(trialFile);
  await rm(trialFile.replace(/\.tsx$/u, ".prompt.md"));
  // The repo's formatter, on everything the promotion wrote (the trial's own text was never formatted).
  // Only the files it wrote: formatting the whole tests folder rewrote other components' tests it never touched.
  const pack = join(src, "packs", target.pack);
  const touched =
    target.pack === "core"
      ? [file, test]
      : [
          file,
          test,
          ...["index.ts", "model.ts", "tests/pack.test.ts", "tests/contracts.test.ts"].map((name) =>
            join(pack, name),
          ),
        ].filter((path) => existsSync(path));
  const formatted = spawnSync(join(pkg, "../../node_modules/.bin/prettier"), ["--write", ...touched], {
    cwd: pkg,
    encoding: "utf8",
  });
  if (formatted.status !== 0) throw new Error(`prettier failed: ${formatted.stderr}`);
  return { file, test };
}

async function main(args: string[]) {
  const [file, ...rest] = args;
  const flag = (name: string) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : undefined);
  const [id, pack, part, textsFile, shapeFile] = [
    flag("--id"),
    flag("--pack"),
    flag("--part"),
    flag("--texts"),
    flag("--shape"),
  ];
  if (!file || !id || !pack || !part || !textsFile || !shapeFile)
    throw new Error(
      "Usage: pnpm trial:promote <src/trial/TrialId.tsx> --part <part-id> --id <CatalogId> --pack <pack|core> --texts <texts.json> --shape <shape.json>",
    );
  if (!/^[A-Z][A-Za-z0-9]*$/u.test(id)) throw new Error(`Invalid component id: ${id}`);
  const texts = textsSchema.parse(JSON.parse(await readFile(resolve(textsFile), "utf8")));
  const shape = shapeSchema.parse(JSON.parse(await readFile(resolve(shapeFile), "utf8")));
  const done = await promotePart(resolve(file), part, { id, pack }, texts, shape);
  console.log(`${relative(pkg, done.file)}\n${relative(pkg, done.test)}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main(process.argv.slice(2)).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
